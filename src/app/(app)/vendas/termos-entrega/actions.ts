"use server";

import { createHash, randomUUID } from "node:crypto";
import { situacaoLink } from "@/lib/assinaturas/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { avisar, checar } from "@/lib/aviso";
import { hojeISO } from "@/lib/data-br";
import type { Json, TablesInsert } from "@/lib/database.types";
import { enviarEmail } from "@/lib/email";
import { avisoEnvioAssinatura, emailAssinaturaTermo } from "@/lib/termo-entrega/email-assinatura";
import { obterSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { REGRA_CALCULO, dataBR } from "@/lib/termo-entrega/calculo";
import {
  calcularDocumento,
  compradores,
  descreverAlteracoes,
  documentoVazio,
  montarRetrato,
  normalizarDocumento,
  pendenciasParaGerar,
  podeCancelar,
  podeCriarNovaVersao,
  podeEditarConteudo,
  podeEnviarParaAssinatura,
  podeVoltarParaEdicao,
  vendedores,
  type Alteracao,
  type DocumentoTermo,
  type StatusTermo,
} from "@/lib/termo-entrega/conteudo";
import { formatarCentavos, textoParaCentavos } from "@/lib/termo-entrega/extenso";
import { exigirUsuario } from "@/lib/usuario-atual";
import { BUCKET_TERMOS, carregarModelo, carregarPermissoes, carregarTermo } from "./dados";

const BASE = "/vendas/termos-entrega";

async function contexto(exigir: "operar" | "configurar" = "operar") {
  const sessao = await exigirUsuario();
  if (!sessao) return null;
  const supabase = await createClient({ timeoutMs: 15_000 });
  const perms = await carregarPermissoes(supabase, sessao.userId, sessao.nivel);
  if (!perms[exigir]) {
    await avisar("erro", exigir === "configurar" ? "Só diretor ou gerente alteram o modelo do termo." : "Você não tem permissão para alterar termos de entrega.");
    return null;
  }
  return { supabase, tenantId: sessao.tenantId, autor: { id: sessao.userId, nome: sessao.usuario.nome }, email: sessao.user.email ?? null };
}
type Contexto = NonNullable<Awaited<ReturnType<typeof contexto>>>;

async function registrar(ctx: Contexto, termoId: string, versao: number, alteracoes: Alteracao[]) {
  if (alteracoes.length === 0) return;
  await ctx.supabase.from("termo_entrega_eventos").insert(
    alteracoes.map((a) => ({
      tenant_id: ctx.tenantId,
      termo_id: termoId,
      versao,
      acao: a.acao,
      descricao: a.descricao.slice(0, 1000),
      anterior: (a.anterior ?? null) as Json,
      novo: (a.novo ?? null) as Json,
      usuario_id: ctx.autor.id,
      usuario_nome: ctx.autor.nome,
    }))
  );
}

function atualizar(id?: string) {
  revalidatePath(BASE);
  if (id) revalidatePath(`${BASE}/${id}`);
}

/** Colunas do termo a partir do documento (acerto sempre recalculado no servidor). */
function colunasDoTermo(doc: DocumentoTermo) {
  const { acerto } = calcularDocumento(doc);
  return {
    processo_id: doc.processoId,
    imovel_endereco: doc.imovel.endereco || null,
    imovel_area_privativa: doc.imovel.areaPrivativa || null,
    imovel_matricula: doc.imovel.matricula || null,
    imovel_cartorio: doc.imovel.cartorio || null,
    imovel_inscricao_iptu: doc.imovel.inscricaoIptu || null,
    imovel_outros: doc.imovel.outros || null,
    data_entrega: doc.dataEntrega,
    hora_entrega: doc.horaEntrega || null,
    marco: doc.marco,
    marco_data: doc.marco === "entrega" ? null : doc.marcoData,
    demais_encargos: doc.demais as unknown as Json,
    ressarcimento: doc.ressarcimento as unknown as Json,
    clausula: doc.clausula as unknown as Json,
    local_assinatura: doc.local,
    data_documento: doc.dataDocumento,
    comprador_deve_centavos: acerto.compradorDeveCentavos,
    vendedor_deve_centavos: acerto.vendedorDeveCentavos,
    saldo_centavos: acerto.saldoCentavos,
    saldo_a_favor: acerto.aFavorDe,
    regra_calculo: REGRA_CALCULO,
    vendedores_nomes: vendedores(doc).map((p) => p.nome).join("; ") || null,
    compradores_nomes: compradores(doc).map((p) => p.nome).join("; ") || null,
  };
}

function linhasPartes(doc: DocumentoTermo, termoId: string, tenantId: string): TablesInsert<"termo_entrega_partes">[] {
  return doc.partes.map((p, ordem) => ({
    id: p.id,
    tenant_id: tenantId,
    termo_id: termoId,
    papel: p.papel,
    nome: p.nome,
    cpf_cnpj: p.cpfCnpj || null,
    rg: p.rg || null,
    email: p.email || null,
    cliente_id: p.clienteId,
    ordem,
  }));
}

function linhasEncargos(doc: DocumentoTermo, termoId: string, tenantId: string) {
  const { calculos } = calcularDocumento(doc);
  return doc.encargos.map((e, ordem) => {
    const c = calculos[e.id];
    return {
      id: e.id,
      tenant_id: tenantId,
      termo_id: termoId,
      ordem,
      categoria: e.categoria,
      descricao: e.descricao,
      competencia: e.competencia || null,
      periodo_inicio: e.periodoInicio,
      periodo_fim: e.periodoFim,
      vencimento: e.vencimento,
      valor_total_centavos: e.valorTotalCentavos,
      pago_por: e.pagoPor,
      responsavel: e.responsavel,
      tipo_calculo: e.tipoCalculo,
      manual_vendedor_centavos: e.manualVendedorCentavos,
      manual_comprador_centavos: e.manualCompradorCentavos,
      observacao: e.observacao || null,
      dias_total: c.diasTotal,
      dias_vendedor: c.diasVendedor,
      dias_comprador: c.diasComprador,
      parte_vendedor_centavos: c.parteVendedorCentavos,
      parte_comprador_centavos: c.parteCompradorCentavos,
      ressarcimento_centavos: c.ressarcimentoCentavos,
      ressarcimento_de: c.ressarcimentoDe,
      memoria_calculo: c.valido ? c.memoria : c.erros.join(" "),
      regra_calculo: REGRA_CALCULO,
      atualizado_em: new Date().toISOString(),
    };
  });
}

async function gravarDocumento(ctx: Contexto, id: string, doc: DocumentoTermo, alteracoes: Alteracao[], opcoes: { novo: boolean; atualizadoEm?: string; duplicadoDe?: string | null }) {
  const resposta = await ctx.supabase.rpc("termo_entrega_gravar", {
    p_id: id, p_novo: opcoes.novo,
    p_termo: colunasDoTermo(doc) as Json,
    p_partes: linhasPartes(doc, id, ctx.tenantId) as unknown as Json,
    p_encargos: linhasEncargos(doc, id, ctx.tenantId) as unknown as Json,
    p_eventos: alteracoes as unknown as Json,
    p_atualizado_em: opcoes.atualizadoEm,
    p_duplicado_de: opcoes.duplicadoDe ?? undefined,
  });
  if (!(await checar(Promise.resolve(resposta), "salvar o termo completo"))) {
    return { ok: false as const, erro: resposta.error?.code === "40001" ? "Este termo foi alterado em outra janela. Recarregue a página antes de salvar." : "Não foi possível confirmar o salvamento. Confira sua conexão e tente novamente." };
  }
  const resultado = resposta.data as { id: string; atualizado_em: string; anexos_removidos: string[] } | null;
  if (!resultado?.id || !resultado.atualizado_em) return { ok: false as const, erro: "O servidor não confirmou o salvamento." };
  // A transação já confirmou. Falha na limpeza física não desfaz nem mascara o salvamento.
  if (resultado.anexos_removidos.length) {
    try {
      await checar(ctx.supabase.storage.from(BUCKET_TERMOS).remove(resultado.anexos_removidos), "limpar arquivos de encargos removidos");
    } catch { /* Metadados já removidos; arquivos continuam privados. */ }
  }
  atualizar(id);
  return { ok: true as const, atualizadoEm: resultado.atualizado_em };
}

async function inserirTermo(ctx: Contexto, doc: DocumentoTermo, extra: { id?: string; duplicadoDe?: string | null; descricao?: string } = {}): Promise<string | null> {
  const id = extra.id ?? randomUUID();
  const r = await gravarDocumento(ctx, id, doc, [{ acao: "criado", descricao: extra.descricao ?? "Termo criado em branco.", novo: { processo_id: doc.processoId, duplicado_de: extra.duplicadoDe ?? null } }], { novo: true, duplicadoDe: extra.duplicadoDe });
  return r.ok ? id : null;
}

// ---------------------------------------------------------------
// criar (em branco ou a partir de uma venda)
// ---------------------------------------------------------------

async function prepararTermo(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const solicitacaoId = String(formData.get("solicitacao_id") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(solicitacaoId)) {
    await avisar("erro", "Atualize a página antes de criar o termo.");
    return;
  }
  const modelo = await carregarModelo(ctx.supabase, ctx.tenantId);
  const doc = documentoVazio(modelo);
  const processoId = String(formData.get("processo_id") ?? "").trim();

  if (processoId) {
    const { data: processoRaw } = await ctx.supabase
      .from("processos")
      .select(
        `id, numero_processo, categoria,
         imoveis ( endereco, area_construida, matricula, inscricao_iptu, cep ),
         comprador:clientes!processos_comprador_id_fkey ( id, nome, cpf_cnpj, rg, email ),
         vendedor:clientes!processos_vendedor_id_fkey ( id, nome, cpf_cnpj, rg, email )`
      )
      .eq("id", processoId)
      .eq("tenant_id", ctx.tenantId)
      .eq("categoria", "venda")
      .maybeSingle();
    type Cliente = { id: string; nome: string; cpf_cnpj: string | null; rg: string | null; email: string | null } | null;
    const processo = processoRaw as unknown as {
      id: string;
      imoveis: { endereco: string; area_construida: string | null; matricula: string | null; inscricao_iptu: string | null; cep: string | null } | null;
      comprador: Cliente;
      vendedor: Cliente;
    } | null;
    if (!processo) {
      await avisar("erro", "Venda não encontrada.");
      return;
    }
    doc.processoId = processo.id;
    const parte = (c: Cliente, papel: "vendedor" | "comprador") => {
      if (c) doc.partes.push({ id: randomUUID(), papel, nome: c.nome, cpfCnpj: c.cpf_cnpj ?? "", rg: c.rg ?? "", email: c.email ?? "", clienteId: c.id });
    };
    parte(processo.vendedor, "vendedor");
    parte(processo.comprador, "comprador");
    if (processo.imoveis) {
      doc.imovel.endereco = [processo.imoveis.endereco, processo.imoveis.cep ? `CEP ${processo.imoveis.cep}` : ""].filter(Boolean).join(", ");
      doc.imovel.areaPrivativa = processo.imoveis.area_construida ?? "";
      doc.imovel.matricula = processo.imoveis.matricula ?? "";
      doc.imovel.inscricaoIptu = processo.imoveis.inscricao_iptu ?? "";
    }
    // data prevista: etapa de entrega de chaves da venda, se existir
    const { data: etapa, error: erroEtapa } = await ctx.supabase
      .from("etapas")
      .select("data_prevista, data_realizada")
      .eq("processo_id", processo.id)
      .ilike("nome", "%chave%")
      .order("ordem")
      .limit(1)
      .maybeSingle();
    if (erroEtapa) throw new Error("Não foi possível consultar a data de entrega.");
    doc.dataEntrega = etapa?.data_realizada ?? etapa?.data_prevista ?? null;
  }

  return inserirTermo(ctx, normalizarDocumento(doc, modelo), { id: solicitacaoId, descricao: processoId ? "Termo criado a partir de uma venda." : "Termo criado em branco." });
}

export async function criarTermo(formData: FormData) {
  let id: string | null | undefined;
  try {
    id = await prepararTermo(formData);
  } catch {
    await avisar("erro", "Não foi possível confirmar a criação. Confira sua conexão e tente novamente nesta tela.");
    return;
  }
  if (id) redirect(`${BASE}/${id}`);
}

// ---------------------------------------------------------------
// salvar rascunho (chamado pelo editor)
// ---------------------------------------------------------------

export async function salvarTermo(id: string, bruto: unknown, atualizadoEm: string): Promise<{ ok: boolean; erro?: string; atualizadoEm?: string }> {
  try {
  const ctx = await contexto();
  if (!ctx) return { ok: false, erro: "Sem permissão para alterar termos de entrega." };
  const atual = await carregarTermo(ctx.supabase, id, ctx.tenantId);
  if (!atual) return { ok: false, erro: "Termo não encontrado." };
  if (!podeEditarConteudo(atual.termo.status)) return { ok: false, erro: "Este termo não está em rascunho. Volte para edição ou crie uma nova versão." };

  const doc = normalizarDocumento(bruto, atual.modelo);
  // a venda vinculada não muda pela tela de edição
  doc.processoId = atual.documento.processoId;

  return await gravarDocumento(ctx, id, doc, descreverAlteracoes(atual.documento, doc), { novo: false, atualizadoEm });
  } catch {
    return { ok: false, erro: "Não foi possível confirmar o salvamento. Suas alterações continuam nesta tela; confira sua conexão e tente novamente." };
  }
}

// ---------------------------------------------------------------
// gerar a versão definitiva (retrato imutável)
// ---------------------------------------------------------------

export async function gerarDocumento(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const id = String(formData.get("id") ?? "");
  const atual = await carregarTermo(ctx.supabase, id, ctx.tenantId);
  if (!atual) return;
  if (!podeEditarConteudo(atual.termo.status)) {
    await avisar("erro", "Só um rascunho pode ser gerado.");
    return;
  }
  const pendencias = pendenciasParaGerar(atual.documento);
  if (pendencias.length) {
    await avisar("erro", `Falta para gerar: ${pendencias.slice(0, 3).join(" ")}${pendencias.length > 3 ? ` (+${pendencias.length - 3})` : ""}`);
    return;
  }
  const agora = new Date().toISOString();
  const retrato = montarRetrato(atual.documento, { codigo: atual.termo.codigo, versao: atual.termo.versao, geradoEm: agora, geradoPorNome: ctx.autor.nome, modelo: atual.modelo });
  const hash = createHash("sha256").update(JSON.stringify(retrato)).digest("hex");
  const linha = {
    tenant_id: ctx.tenantId,
    termo_id: id,
    versao: atual.termo.versao,
    retrato: retrato as unknown as NonNullable<Json>,
    hash,
    gerado_por: ctx.autor.id,
    gerado_por_nome: ctx.autor.nome,
    gerado_em: agora,
  };
  if (!(await checar(ctx.supabase.from("termo_entrega_versoes").upsert(linha, { onConflict: "termo_id,versao" }), "gerar o documento"))) return;
  if (!(await checar(ctx.supabase.from("termos_entrega").update({ status: "gerado", gerado_em: agora, atualizado_por: ctx.autor.id }).eq("id", id), "gerar o documento"))) return;
  await registrar(ctx, id, atual.termo.versao, [
    { acao: "pdf_gerado", descricao: `Documento gerado (versão ${atual.termo.versao}). Saldo: ${retrato.textos.resultado}`, novo: { hash, saldo_centavos: retrato.acerto.saldoCentavos, a_favor_de: retrato.acerto.aFavorDe } },
  ]);
  atualizar(id);
  await avisar("sucesso", "Documento gerado. Agora é só enviar para assinatura.");
  redirect(`${BASE}/${id}`);
}

export async function voltarParaEdicao(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const id = String(formData.get("id") ?? "");
  const { data: termo } = await ctx.supabase.from("termos_entrega").select("status, versao").eq("id", id).maybeSingle();
  if (!termo) return;
  if (!podeVoltarParaEdicao(termo.status as StatusTermo)) {
    await avisar("erro", "Este termo já recebeu assinatura. Para alterar, crie uma nova versão.");
    return;
  }
  // links de assinatura ainda não usados deixam de valer
  await ctx.supabase.from("termo_entrega_signatarios").delete().eq("termo_id", id).eq("versao", termo.versao).is("assinado_em", null);
  if (!(await checar(ctx.supabase.from("termos_entrega").update({ status: "rascunho", enviado_em: null, atualizado_por: ctx.autor.id }).eq("id", id), "voltar para edição"))) return;
  await registrar(ctx, id, termo.versao, [{ acao: "voltou_para_edicao", descricao: "Termo voltou para edição (links de assinatura anteriores cancelados).", anterior: { status: termo.status } }]);
  atualizar(id);
  redirect(`${BASE}/${id}`);
}

// ---------------------------------------------------------------
// assinatura
// ---------------------------------------------------------------

type SignatarioEnvio = { id: string; termo_id: string; versao: number; token: string; nome_esperado: string; papel: string; email: string | null };

/** Manda o e-mail com o link pessoal de assinatura e registra no histórico. */
async function mandarEmailAssinatura(ctx: Contexto, s: SignatarioEnvio, termo: { codigo: string; imovel_endereco: string | null }): Promise<boolean> {
  if (!s.email) return false;
  const link = `${await obterSiteUrl()}/assinar-termo/${s.token}`;
  const email = emailAssinaturaTermo({ nome: s.nome_esperado, papel: s.papel, endereco: termo.imovel_endereco, codigo: termo.codigo, link });
  try {
    await enviarEmail({ destinatarios: [s.email], assunto: email.assunto, texto: email.texto, html: email.html, nomeRemetente: "Sacra Imóveis", responderPara: ctx.email });
  } catch (erro) {
    console.error("termo-entrega: falha ao enviar e-mail de assinatura", erro instanceof Error ? erro.message : erro);
    return false;
  }
  await ctx.supabase.from("termo_entrega_signatarios").update({ email_enviado_em: new Date().toISOString() }).eq("id", s.id);
  await registrar(ctx, s.termo_id, s.versao, [{ acao: "link_enviado_por_email", descricao: `Link de assinatura enviado por e-mail para ${s.nome_esperado} (${s.email}).` }]);
  return true;
}

export async function enviarParaAssinatura(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const id = String(formData.get("id") ?? "");
  const atual = await carregarTermo(ctx.supabase, id, ctx.tenantId);
  if (!atual) return;
  if (!podeEnviarParaAssinatura(atual.termo.status)) {
    await avisar("erro", "Gere o documento antes de enviar para assinatura.");
    return;
  }
  const versao = atual.versoes.find((v) => v.versao === atual.termo.versao);
  if (!versao) {
    await avisar("erro", "Não encontrei a versão gerada. Gere o documento novamente.");
    return;
  }
  // quem assina é quem está no retrato da versão (não no rascunho)
  const partes = [...vendedores(versao.retrato.documento), ...compradores(versao.retrato.documento)];
  await ctx.supabase.from("termo_entrega_signatarios").delete().eq("termo_id", id).eq("versao", atual.termo.versao).is("assinado_em", null);
  const { data: criados, error } = await ctx.supabase.from("termo_entrega_signatarios").insert(
    partes.map((p, ordem) => ({ tenant_id: ctx.tenantId, termo_id: id, versao: atual.termo.versao, parte_id: p.id, papel: p.papel, nome_esperado: p.nome, email: p.email || null, ordem }))
  ).select("id, termo_id, versao, token, nome_esperado, papel, email, ordem");
  if (error) {
    await avisar("erro", `Não foi possível criar os links de assinatura: ${error.message}`);
    return;
  }
  const agora = new Date().toISOString();
  if (!(await checar(ctx.supabase.from("termos_entrega").update({ status: "aguardando_assinatura", enviado_em: agora, atualizado_por: ctx.autor.id }).eq("id", id), "enviar para assinatura"))) return;
  await registrar(ctx, id, atual.termo.versao, [{ acao: "enviado_para_assinatura", descricao: `Links de assinatura criados para ${partes.length} pessoa(s).`, novo: { signatarios: partes.map((p) => p.nome) } }]);

  // já manda o link por e-mail para quem tem e-mail no termo
  const resultado = { enviados: [] as string[], semEmail: [] as string[], falhas: [] as string[] };
  for (const sig of [...(criados ?? [])].sort((x, y) => x.ordem - y.ordem)) {
    if (!sig.email) { resultado.semEmail.push(sig.nome_esperado); continue; }
    const ok = await mandarEmailAssinatura(ctx, sig, { codigo: atual.termo.codigo, imovel_endereco: atual.termo.imovel_endereco });
    (ok ? resultado.enviados : resultado.falhas).push(sig.nome_esperado);
  }
  atualizar(id);
  const aviso = avisoEnvioAssinatura(resultado);
  await avisar(aviso.tipo, aviso.texto);
}

export async function enviarLinkPorEmail(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const signatarioId = String(formData.get("signatario_id") ?? "");
  const { data: s } = await ctx.supabase.from("termo_entrega_signatarios").select("*, termos_entrega ( codigo, imovel_endereco, status, versao )").eq("id", signatarioId).maybeSingle();
  const termo = (s as unknown as { termos_entrega: { codigo: string; imovel_endereco: string | null; status: string; versao: number } | null } | null)?.termos_entrega;
  if (!s || !termo) return;
  if (s.assinado_em || s.versao !== termo.versao || !["aguardando_assinatura", "parcialmente_assinado"].includes(termo.status)) {
    await avisar("erro", "Este link não está mais aguardando assinatura.");
    return;
  }
  const situacao = situacaoLink({ assinadoEm: s.assinado_em, expiraEm: s.link_expira_em, revogadoEm: s.link_revogado_em, documentoAberto: true });
  if (situacao !== "valido") {
    await avisar("erro", situacao === "revogado" ? "Este link foi revogado e não pode ser enviado." : "Este link venceu e não pode ser enviado.");
    return;
  }
  if (!s.email) {
    await avisar("erro", `${s.nome_esperado} não tem e-mail no termo. Copie o link e envie por outro meio.`);
    return;
  }
  if (!(await mandarEmailAssinatura(ctx, s, termo))) {
    await avisar("erro", "Não foi possível enviar o e-mail. Tente novamente.");
    return;
  }
  atualizar(s.termo_id);
  await avisar("sucesso", `Link enviado para ${s.email}.`);
}

// ---------------------------------------------------------------
// nova versão, cancelar, duplicar, responsável
// ---------------------------------------------------------------

export async function criarNovaVersao(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const id = String(formData.get("id") ?? "");
  const { data: termo } = await ctx.supabase.from("termos_entrega").select("status, versao").eq("id", id).maybeSingle();
  if (!termo) return;
  if (!podeCriarNovaVersao(termo.status as StatusTermo)) {
    await avisar("erro", "Nova versão só é necessária depois de alguma assinatura. Use “Voltar para edição”.");
    return;
  }
  // links ainda não assinados da versão antiga deixam de valer; as assinaturas feitas ficam guardadas
  await ctx.supabase.from("termo_entrega_signatarios").delete().eq("termo_id", id).eq("versao", termo.versao).is("assinado_em", null);
  const nova = termo.versao + 1;
  if (!(await checar(ctx.supabase.from("termos_entrega").update({ status: "rascunho", versao: nova, gerado_em: null, enviado_em: null, assinado_em: null, atualizado_por: ctx.autor.id }).eq("id", id), "criar a nova versão"))) return;
  await registrar(ctx, id, nova, [
    { acao: "nova_versao", descricao: `Versão ${nova} criada como nova minuta. A versão ${termo.versao} (${termo.status === "assinado" ? "assinada" : "parcialmente assinada"}) fica preservada.`, anterior: { versao: termo.versao, status: termo.status }, novo: { versao: nova } },
  ]);
  atualizar(id);
  redirect(`${BASE}/${id}`);
}

export async function cancelarTermo(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const id = String(formData.get("id") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim().slice(0, 500) || null;
  const { data: termo } = await ctx.supabase.from("termos_entrega").select("status, versao").eq("id", id).maybeSingle();
  if (!termo || !podeCancelar(termo.status as StatusTermo)) return;
  await ctx.supabase.from("termo_entrega_signatarios").delete().eq("termo_id", id).eq("versao", termo.versao).is("assinado_em", null);
  if (!(await checar(ctx.supabase.from("termos_entrega").update({ status: "cancelado", cancelado_em: new Date().toISOString(), cancelado_por: ctx.autor.id, cancelado_motivo: motivo }).eq("id", id), "cancelar o termo"))) return;
  await registrar(ctx, id, termo.versao, [{ acao: "cancelado", descricao: `Termo cancelado${motivo ? `: ${motivo}` : "."}`, anterior: { status: termo.status } }]);
  atualizar(id);
  await avisar("sucesso", "Termo cancelado. O histórico e os documentos continuam guardados.");
}

export async function duplicarTermo(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const id = String(formData.get("id") ?? "");
  const origem = await carregarTermo(ctx.supabase, id, ctx.tenantId);
  if (!origem) return;
  // cópia com ids novos; sem assinaturas, versões ou anexos
  const mapa = new Map<string, string>();
  const copia: DocumentoTermo = JSON.parse(JSON.stringify(origem.documento));
  copia.partes = copia.partes.map((p) => {
    const novo = randomUUID();
    mapa.set(p.id, novo);
    return { ...p, id: novo };
  });
  copia.encargos = copia.encargos.map((e) => ({ ...e, id: randomUUID() }));
  copia.ressarcimento.beneficiario = copia.ressarcimento.beneficiario === "outro" ? "outro" : (mapa.get(copia.ressarcimento.beneficiario) ?? "");
  copia.dataDocumento = null;
  const novoId = await inserirTermo(ctx, normalizarDocumento(copia, origem.modelo), { duplicadoDe: id, descricao: `Termo criado como cópia de ${origem.termo.codigo}.` });
  if (!novoId) return;
  atualizar();
  redirect(`${BASE}/${novoId}`);
}

export async function salvarResponsavel(formData: FormData) {
  const ctx = await contexto();
  if (!ctx) return;
  const id = String(formData.get("id") ?? "");
  const responsavelId = String(formData.get("responsavel_id") ?? "").trim() || null;
  const { data: termo } = await ctx.supabase.from("termos_entrega").select("responsavel_id, versao, status").eq("id", id).maybeSingle();
  if (!termo || termo.status === "cancelado" || termo.responsavel_id === responsavelId) return;
  if (!(await checar(ctx.supabase.from("termos_entrega").update({ responsavel_id: responsavelId }).eq("id", id), "alterar o responsável"))) return;
  await registrar(ctx, id, termo.versao, [{ acao: "responsavel_alterado", descricao: "Responsável pelo termo alterado.", anterior: { responsavel_id: termo.responsavel_id }, novo: { responsavel_id: responsavelId } }]);
  atualizar(id);
}

// ---------------------------------------------------------------
// anexos (comprovantes por encargo)
// ---------------------------------------------------------------

export async function registrarAnexo(termoId: string, encargoId: string | null, caminho: string, nome: string, tamanho: number): Promise<{ ok: boolean; erro?: string; id?: string }> {
  const ctx = await contexto();
  if (!ctx) return { ok: false, erro: "Sem permissão." };
  if (!caminho.startsWith(`${ctx.tenantId}/${termoId}/`)) return { ok: false, erro: "Arquivo em local inválido." };
  const { data: termo } = await ctx.supabase.from("termos_entrega").select("versao").eq("id", termoId).maybeSingle();
  if (!termo) return { ok: false, erro: "Termo não encontrado." };
  const { data, error } = await ctx.supabase
    .from("termo_entrega_anexos")
    .insert({ tenant_id: ctx.tenantId, termo_id: termoId, encargo_id: encargoId, caminho, nome: nome.slice(0, 200), tamanho, enviado_por: ctx.autor.id, enviado_por_nome: ctx.autor.nome })
    .select("id")
    .single();
  if (error || !data) return { ok: false, erro: error?.message ?? "Não foi possível registrar o anexo." };
  await registrar(ctx, termoId, termo.versao, [{ acao: "anexo_adicionado", descricao: `Anexo adicionado: ${nome}.`, novo: { encargo_id: encargoId } }]);
  revalidatePath(`${BASE}/${termoId}`);
  return { ok: true, id: data.id };
}

export async function removerAnexo(anexoId: string): Promise<{ ok: boolean; erro?: string }> {
  const ctx = await contexto();
  if (!ctx) return { ok: false, erro: "Sem permissão." };
  const { data: anexo } = await ctx.supabase.from("termo_entrega_anexos").select("*, termos_entrega ( versao )").eq("id", anexoId).maybeSingle();
  if (!anexo) return { ok: false, erro: "Anexo não encontrado." };
  const { error } = await ctx.supabase.from("termo_entrega_anexos").delete().eq("id", anexoId);
  if (error) return { ok: false, erro: error.message };
  await ctx.supabase.storage.from(BUCKET_TERMOS).remove([anexo.caminho]);
  const versao = (anexo as unknown as { termos_entrega: { versao: number } | null }).termos_entrega?.versao ?? 1;
  await registrar(ctx, anexo.termo_id, versao, [{ acao: "anexo_removido", descricao: `Anexo removido: ${anexo.nome}.` }]);
  revalidatePath(`${BASE}/${anexo.termo_id}`);
  return { ok: true };
}

// ---------------------------------------------------------------
// modelo (Configurações › Termo de entrega de chaves)
// ---------------------------------------------------------------

export async function salvarModeloTermo(formData: FormData) {
  const ctx = await contexto("configurar");
  if (!ctx) return;
  const txt = (nome: string, limite: number) => String(formData.get(nome) ?? "").trim().slice(0, limite);
  const inteiro = (nome: string, padrao: number, min: number, max: number) => {
    const n = Math.round(Number(formData.get(nome)));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : padrao;
  };
  const { data: anterior } = await ctx.supabase.from("termo_entrega_config").select("*").eq("tenant_id", ctx.tenantId).maybeSingle();
  const timbradoNovo = txt("timbrado_caminho", 400);
  if (timbradoNovo && !timbradoNovo.startsWith(`${ctx.tenantId}/timbrado/`)) {
    await avisar("erro", "Arquivo do papel timbrado em local inválido.");
    return;
  }
  const novo = {
    tenant_id: ctx.tenantId,
    clausula_padrao: txt("clausula_padrao", 6000) || null,
    prazo_transferencia_dias: inteiro("prazo_transferencia_dias", 10, 0, 365),
    multa_diaria_centavos: Math.max(0, textoParaCentavos(formData.get("multa_diaria"))),
    observacoes_padrao: txt("observacoes_padrao", 3000) || null,
    texto_complementar: txt("texto_complementar", 3000) || null,
    cidade: txt("cidade", 120) || "Brasília – DF",
    timbrado_caminho: formData.get("timbrado_padrao") === "on" ? null : timbradoNovo || anterior?.timbrado_caminho || null,
    margem_superior: inteiro("margem_superior", 122, 40, 300),
    margem_inferior: inteiro("margem_inferior", 104, 40, 300),
    atualizado_por: ctx.autor.id,
    atualizado_em: new Date().toISOString(),
  };
  if (!(await checar(ctx.supabase.from("termo_entrega_config").upsert(novo), "salvar o modelo"))) return;
  await ctx.supabase.from("termo_entrega_eventos").insert({
    tenant_id: ctx.tenantId,
    termo_id: null,
    acao: "modelo_alterado",
    descricao: `Modelo do termo alterado (multa diária ${formatarCentavos(novo.multa_diaria_centavos)}, prazo ${novo.prazo_transferencia_dias} dias úteis). Vale para os próximos termos; os já criados não mudam.`,
    anterior: (anterior ?? null) as Json,
    novo: novo as unknown as Json,
    usuario_id: ctx.autor.id,
    usuario_nome: ctx.autor.nome,
  });
  revalidatePath(`${BASE}/configuracao`);
  await avisar("sucesso", `Modelo salvo em ${dataBR(hojeISO())}. Vale para os próximos termos.`);
}
