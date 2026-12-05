import { NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { exigirUsuario } from "@/lib/usuario-atual";
import { planejarLinhaTempo, type ItemPedido } from "@/lib/vendas/linha-tempo";
import { prazoPadraoEtapa } from "@/lib/vendas/prazos";
import { reconciliarAgendaProcesso, removerEventosDeEtapas } from "@/lib/google-agenda";

const erro = (mensagem: string, status = 400) => NextResponse.json({ ok: false, erro: mensagem }, { status });

/**
 * Salva a linha do tempo editada (ordem, nomes, etapas novas e removidas).
 * POST/JSON para a tela não ficar presa; tudo com a sessão e a RLS de quem
 * está editando. Etapa concluída nunca sai.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const protocolo = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  if (request.headers.get("origin") !== `${protocolo}://${host}`) return erro("Origem não permitida.", 403);

  const sessao = await exigirUsuario();
  if (!sessao) return erro("Sessão expirada. Entre de novo.", 401);
  const { id: processoId } = await params;
  const corpo = (await request.json().catch(() => null)) as { etapas?: ItemPedido[] } | null;
  if (!corpo || !Array.isArray(corpo.etapas)) return erro("Pedido inválido.");

  const supabase = await createClient();
  const [{ data: processo }, { data: podeEditar }] = await Promise.all([
    supabase.from("processos").select("id, responsavel_id, data_assinatura").eq("id", processoId).maybeSingle(),
    supabase.rpc("usuario_pode_editar"),
  ]);
  if (!processo) return erro("Processo não encontrado ou sem acesso.", 404);
  if (podeEditar !== true) return erro("Você não tem permissão para editar este processo.", 403);

  const { data: existentes, error: erroLeitura } = await supabase
    .from("etapas")
    .select("id, nome, status")
    .eq("processo_id", processoId)
    .eq("especial", false);
  if (erroLeitura) return erro("Não foi possível ler as etapas. Tente de novo.", 500);

  const pedido = corpo.etapas.map((e) => ({ id: typeof e?.id === "string" && e.id ? e.id : null, nome: String(e?.nome ?? "") }));
  const r = planejarLinhaTempo(existentes ?? [], pedido);
  if (!r.ok) return erro(r.erro);
  const { plano } = r;

  if (plano.remover.length) {
    await removerEventosDeEtapas(supabase, plano.remover);
    const { error } = await supabase.from("etapas").delete().in("id", plano.remover).eq("processo_id", processoId).neq("status", "concluida");
    if (error) return erro("Não foi possível tirar as etapas removidas.", 500);
  }
  for (const m of plano.manter) {
    const { error } = await supabase
      .from("etapas")
      .update(m.renomear ? { ordem: m.ordem, nome: m.nome } : { ordem: m.ordem })
      .eq("id", m.id)
      .eq("processo_id", processoId);
    if (error) return erro("Não foi possível salvar a ordem das etapas.", 500);
  }
  if (plano.criar.length) {
    const { error } = await supabase.from("etapas").insert(
      plano.criar.map((c) => ({
        processo_id: processoId,
        nome: c.nome,
        ordem: c.ordem,
        status: "pendente",
        especial: false,
        responsavel_id: processo.responsavel_id ?? sessao.userId,
        data_prevista: prazoPadraoEtapa(c.nome, processo.data_assinatura),
      })),
    );
    if (error) return erro("Não foi possível incluir as etapas novas.", 500);
  }

  const mudancas = [
    plano.criar.length && `incluiu ${plano.criar.map((c) => c.nome).join(", ")}`,
    plano.remover.length && `tirou ${plano.remover.length} etapa(s)`,
    plano.manter.some((m) => m.renomear) && `renomeou ${plano.manter.filter((m) => m.renomear).map((m) => m.nome).join(", ")}`,
  ].filter(Boolean);
  await supabase.from("historico").insert({
    processo_id: processoId,
    usuario_id: sessao.userId,
    acao: "editou a linha do tempo",
    detalhe: { resumo: mudancas.length ? mudancas.join("; ") : "reordenou as etapas", etapas: plano.manter.length + plano.criar.length },
  });

  after(() => reconciliarAgendaProcesso(supabase, processoId));
  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/");
  revalidatePath("/calendario");
  return NextResponse.json({ ok: true, criadas: plano.criar.length, removidas: plano.remover.length });
}
