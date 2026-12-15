import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { enviarEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  aplicarCampos,
  BUCKET_COMUNICADOS,
  caminhoAnexo,
  erroAnexos,
  erroComunicado,
  filtrarDestinatarios,
  formatoAnexo,
  lerPublico,
  montarDestinatarios,
  normalizarEmails,
  separarEmails,
  textoSimplesComunicado,
  type ContratoResumo,
} from "@/lib/locacao/comunicados";
import {
  baixarAnexos,
  carregarContratosComunicado,
  conferirAnexos,
  contextoGestao,
  htmlComunicado,
  lerAnexosSalvos,
  REMETENTE_LOCACAO,
  RESPONDER_PARA_LOCACAO,
} from "@/lib/locacao/comunicados-servidor";

export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOTE_POR_CHAMADA = 6;

const erro = (mensagem: string, status = 400) => NextResponse.json({ ok: false, erro: mensagem }, { status });

/**
 * E-mail em massa da Locação (só gestão). Tudo por POST/JSON para a tela
 * não ficar presa: o navegador chama "enviar" em lotes até acabar a fila,
 * e um envio interrompido pode ser continuado pelo histórico.
 */
export async function POST(req: Request) {
  const ctx = await contextoGestao();
  if (!ctx) return erro("Só a gestão pode enviar comunicados.", 403);
  const corpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!corpo) return erro("Pedido inválido.");
  const acao = String(corpo.acao ?? "");
  const lote = String(corpo.lote ?? "");

  if (acao === "preparar_anexo") {
    const nome = String(corpo.nome ?? "");
    const tamanho = Number(corpo.tamanho ?? 0);
    const invalido = erroAnexos([{ name: nome, size: tamanho }]);
    if (invalido || !UUID.test(lote)) return erro(invalido ?? "Pedido inválido.");
    const caminho = caminhoAnexo(ctx.tenantId, lote, formatoAnexo(nome)!.extensao, crypto.randomUUID());
    const { data, error } = await createAdminClient().storage.from(BUCKET_COMUNICADOS).createSignedUploadUrl(caminho);
    if (error || !data) return erro("Não foi possível preparar o envio do arquivo.", 500);
    return NextResponse.json({ ok: true, caminho, token: data.token });
  }

  if (acao === "teste" || acao === "criar") {
    const assunto = String(corpo.assunto ?? "").trim();
    const mensagem = String(corpo.mensagem ?? "");
    const publico = lerPublico(corpo.publico);
    const chaves = new Set((Array.isArray(corpo.emails) ? corpo.emails : []).map((e) => normalizarEmails(String(e))).filter((e): e is string => !!e));
    if (!UUID.test(lote)) return erro("Pedido inválido.");

    // a lista é sempre remontada aqui, a partir dos contratos ativos — o navegador só diz quem foi marcado
    const supabase = await createClient();
    const { destinatarios } = montarDestinatarios(await carregarContratosComunicado(supabase, ctx.tenantId));
    const escolhidos = filtrarDestinatarios(destinatarios, { publico }).filter((d) => chaves.has(d.email));
    const invalido = erroComunicado({ assunto, mensagem, quantidade: escolhidos.length });
    if (invalido) return erro(invalido);
    const anexos = await conferirAnexos(ctx.tenantId, lote, corpo.anexos);
    if (!anexos.ok) return erro(anexos.erro);

    if (acao === "teste") {
      if (!ctx.email) return erro("Seu usuário não tem e-mail para receber o teste.");
      const exemplo = escolhidos[0];
      try {
        await enviarEmail({
          destinatarios: [ctx.email],
          assunto: `[Teste] ${aplicarCampos(assunto, exemplo)}`,
          html: htmlComunicado(aplicarCampos(assunto, exemplo), aplicarCampos(mensagem, exemplo)),
          texto: textoSimplesComunicado(aplicarCampos(mensagem, exemplo)),
          nomeRemetente: REMETENTE_LOCACAO,
          responderPara: RESPONDER_PARA_LOCACAO,
          anexos: await baixarAnexos(anexos.anexos),
        });
      } catch (e) {
        console.error("comunicados: teste não enviado", e instanceof Error ? e.message : e);
        return erro("Não foi possível enviar o teste. Tente novamente.", 502);
      }
      return NextResponse.json({ ok: true, para: ctx.email, exemplo: exemplo.nome });
    }

    const admin = createAdminClient();
    const { data: comunicado, error: erroCriar } = await admin
      .from("locacao_comunicados")
      .insert({ tenant_id: ctx.tenantId, assunto, mensagem, publico, anexos: anexos.anexos, criado_por: ctx.userId })
      .select("id")
      .single();
    if (erroCriar || !comunicado) return erro("Não foi possível registrar o envio.", 500);
    const { error: erroFila } = await admin.from("locacao_comunicado_envios").insert(
      escolhidos.map((d) => ({ tenant_id: ctx.tenantId, comunicado_id: comunicado.id, cliente_id: d.cliente_id, nome: d.nome, email: d.email, papeis: d.papeis, contratos: d.contratos }))
    );
    if (erroFila) {
      await admin.from("locacao_comunicados").delete().eq("id", comunicado.id);
      return erro("Não foi possível montar a lista de envio.", 500);
    }
    revalidatePath("/locacao/comunicados");
    return NextResponse.json({ ok: true, id: comunicado.id, total: escolhidos.length });
  }

  if (acao === "enviar" || acao === "reenviar_falhas") {
    const id = String(corpo.id ?? "");
    if (!UUID.test(id)) return erro("Pedido inválido.");
    const admin = createAdminClient();
    const { data: com } = await admin.from("locacao_comunicados").select("id, assunto, mensagem, anexos").eq("id", id).eq("tenant_id", ctx.tenantId).maybeSingle();
    if (!com) return erro("Comunicado não encontrado.", 404);

    if (acao === "reenviar_falhas") {
      await admin.from("locacao_comunicado_envios").update({ situacao: "pendente", erro: null }).eq("comunicado_id", id).eq("situacao", "erro");
      await admin.from("locacao_comunicados").update({ concluido_em: null }).eq("id", id);
    }

    // envio que ficou "enviando" por mais de 5 min (aba fechada no meio): não reenviar sozinho, pode já ter saído
    await admin
      .from("locacao_comunicado_envios")
      .update({ situacao: "erro", erro: "Envio interrompido — confira com a pessoa antes de reenviar." })
      .eq("comunicado_id", id)
      .eq("situacao", "enviando")
      .lt("reservado_em", new Date(Date.now() - 5 * 60_000).toISOString());

    const { data: fila } = await admin.from("locacao_comunicado_envios").select("id").eq("comunicado_id", id).eq("situacao", "pendente").order("nome").limit(LOTE_POR_CHAMADA);
    const ids = (fila ?? []).map((f) => f.id);
    let enviados = 0;
    let falhas = 0;
    if (ids.length) {
      const { data: reservados } = await admin
        .from("locacao_comunicado_envios")
        .update({ situacao: "enviando", reservado_em: new Date().toISOString() })
        .in("id", ids)
        .eq("situacao", "pendente")
        .select("id, nome, email, contratos, tentativas");
      let arquivos: Awaited<ReturnType<typeof baixarAnexos>> = [];
      let erroAnexo: string | null = null;
      try {
        arquivos = await baixarAnexos(lerAnexosSalvos(com.anexos));
      } catch (e) {
        erroAnexo = e instanceof Error ? e.message : "Anexo indisponível";
      }
      for (const r of reservados ?? []) {
        const pessoa = { nome: r.nome, contratos: (Array.isArray(r.contratos) ? r.contratos : []) as ContratoResumo[] };
        try {
          if (erroAnexo) throw new Error(erroAnexo);
          const assunto = aplicarCampos(com.assunto, pessoa);
          const texto = aplicarCampos(com.mensagem, pessoa);
          await enviarEmail({ destinatarios: separarEmails(r.email), assunto, html: htmlComunicado(assunto, texto), texto: textoSimplesComunicado(texto), nomeRemetente: REMETENTE_LOCACAO, responderPara: RESPONDER_PARA_LOCACAO, anexos: arquivos });
          await admin.from("locacao_comunicado_envios").update({ situacao: "enviado", enviado_em: new Date().toISOString(), erro: null, tentativas: r.tentativas + 1 }).eq("id", r.id);
          enviados++;
        } catch (e) {
          const msg = (e instanceof Error ? e.message : "Falha no envio").slice(0, 280);
          console.error("comunicados: e-mail não enviado", r.id, msg);
          await admin.from("locacao_comunicado_envios").update({ situacao: "erro", erro: msg, tentativas: r.tentativas + 1 }).eq("id", r.id);
          falhas++;
        }
      }
    }

    const { data: todos } = await admin.from("locacao_comunicado_envios").select("situacao").eq("comunicado_id", id);
    const conta = (s: string) => (todos ?? []).filter((t) => t.situacao === s).length;
    const pendentes = conta("pendente") + conta("enviando");
    if (!pendentes) await admin.from("locacao_comunicados").update({ concluido_em: new Date().toISOString() }).eq("id", id).is("concluido_em", null);
    if (!pendentes) revalidatePath("/locacao/comunicados");
    return NextResponse.json({ ok: true, enviadosAgora: enviados, falhasAgora: falhas, enviados: conta("enviado"), erros: conta("erro"), pendentes, total: (todos ?? []).length });
  }

  return erro("Ação desconhecida.");
}
