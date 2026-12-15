import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";
import { hojeISO } from "@/lib/data-br";
import { lerTodasPaginas } from "@/lib/financeiro/resumo-lista";
import { selecionarLancamentos, type FiltrosLancamentos, type LancamentoFiltravel } from "@/lib/financeiro/selecao-lancamentos";
import { gerarPdfRelatorioLancamentos, montarRelatorio } from "@/lib/financeiro/relatorio-lancamentos";
import { carregarFontesTermo, carregarTimbrado } from "../../../vendas/termos-entrega/dados";

export const maxDuration = 60;

const SITUACAO: Record<string, string> = {
  em_aberto: "Em aberto", vencido: "Vencidos", recorrente: "Recorrentes", pago: "Pagos", cancelado: "Cancelados",
  sem_categoria: "Sem categoria", pendente: "Pendentes", pago_parcial: "Pagos em parte",
};

/**
 * PDF da lista de Lançamentos com os mesmos filtros da tela (sem paginação), para mandar pelo
 * WhatsApp. Só gestão, como todo o Financeiro. Não grava nada.
 */
export async function GET(request: Request) {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo || !usuario.tenant_id) return new Response("Entre no Vitral novamente.", { status: 401 });
  if (!GESTORES.includes(usuario.nivel_acesso)) return new Response("Sem permissão para o Financeiro.", { status: 403 });

  const url = new URL(request.url);
  const f = Object.fromEntries(url.searchParams.entries()) as FiltrosLancamentos;
  const tipo = f.tipo === "receita" ? "receita" : "despesa";
  const hoje = hojeISO();
  if (!f.mes) f.mes = hoje.slice(0, 7);
  if (!f.referencia) f.referencia = f.status === "vencido" ? "todos" : "mes";

  const supabase = await createClient();
  const [{ data: lancs }, { data: baixas }, { data: nomes }] = await Promise.all([
    lerTodasPaginas((inicio, fim) => supabase
      .from("financeiro_lancamentos")
      .select("id, descricao, valor, vencimento, competencia, status, recorrencia_id, pessoa_id, categoria_id, unidade_id, conta_bancaria_id, financeiro_pessoas ( nome ), financeiro_categorias ( nome )")
      .eq("tipo", tipo)
      .order("vencimento").order("id").range(inicio, fim)),
    lerTodasPaginas((inicio, fim) => supabase.from("financeiro_baixas").select("lancamento_id, valor").order("id").range(inicio, fim)),
    Promise.all([
      f.categoria ? supabase.from("financeiro_categorias").select("nome").eq("id", f.categoria).maybeSingle() : null,
      f.pessoa ? supabase.from("financeiro_pessoas").select("nome").eq("id", f.pessoa).maybeSingle() : null,
      f.conta_bancaria ? supabase.from("financeiro_contas_bancarias").select("nome").eq("id", f.conta_bancaria).maybeSingle() : null,
      f.unidade ? supabase.from("financeiro_unidades").select("nome").eq("id", f.unidade).maybeSingle() : null,
    ]).then((r) => ({ data: r.map((x) => x?.data?.nome ?? null) })),
  ]);

  const sel = selecionarLancamentos((lancs ?? []) as unknown as LancamentoFiltravel[], f, hoje);
  const ids = new Set(sel.lancamentos.map((l) => l.id));
  const mesLongo = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
  const dataBR = (d: string) => d.split("-").reverse().join("/");
  const periodo =
    sel.referencia === "todos" ? "Todos os vencimentos"
    : sel.referencia === "hoje" ? `Vencimento hoje (${dataBR(hoje)})`
    : sel.referencia === "dia" ? `Vencimento em ${dataBR(sel.diaSelecionado)}`
    : sel.referencia === "7dias" ? "Vencimento nos próximos 7 dias"
    : `Vencimento em ${mesLongo(sel.competenciaMes)}`;
  const [categoria, pessoa, conta, unidade] = nomes ?? [];
  const filtros = [
    f.status && SITUACAO[f.status] ? `Situação: ${SITUACAO[f.status]}` : "",
    unidade ? `Empresa: ${unidade}` : "",
    categoria ? `Categoria: ${categoria}` : "",
    pessoa ? `${tipo === "receita" ? "Cliente" : "Fornecedor"}: ${pessoa}` : "",
    conta ? `Conta: ${conta}` : "",
    f.competencia ? `Competência: ${f.competencia.split("-").reverse().join("/")}` : "",
    f.q ? `Busca: "${f.q.slice(0, 60)}"` : "",
  ].filter(Boolean);
  const agora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }).format(new Date());
  const relatorio = montarRelatorio(sel.lancamentos, (baixas ?? []).filter((b) => ids.has(b.lancamento_id)), {
    tipo, hoje, titulo: tipo === "receita" ? "Contas a receber" : "Contas a pagar", periodo, filtros, geradoEm: agora, geradoPor: usuario.nome ?? "",
  });

  const origem = url.origin;
  const [timbrado, fontes] = await Promise.all([carregarTimbrado(supabase, "", origem), carregarFontesTermo(origem)]);
  const pdf = await gerarPdfRelatorioLancamentos(relatorio, { timbrado, fontes });
  const nome = `${tipo === "receita" ? "contas-a-receber" : "contas-a-pagar"}-${sel.referencia === "mes" ? sel.competenciaMes : hoje}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nome}"`, "Cache-Control": "no-store" },
  });
}
