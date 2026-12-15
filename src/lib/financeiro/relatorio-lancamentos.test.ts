import { describe, expect, it } from "vitest";
import { gerarPdfRelatorioLancamentos, montarRelatorio } from "./relatorio-lancamentos";
import { selecionarLancamentos } from "./selecao-lancamentos";

const l = (id: string, o: Record<string, unknown>) => ({
  id, descricao: `Conta ${id}`, valor: 100, vencimento: "2026-12-15", competencia: null, status: "pendente", recorrencia_id: null,
  pessoa_id: null, categoria_id: null, unidade_id: null, conta_bancaria_id: null,
  financeiro_pessoas: null, financeiro_categorias: null, ...o,
});
const opcoes = { tipo: "despesa" as const, hoje: "2026-12-15", titulo: "Contas a pagar", periodo: "Dezembro/2026", filtros: [], geradoEm: "15/12/2026 10:00", geradoPor: "Equipe" };

describe("relatório de lançamentos", () => {
  const lista = [
    l("a", { vencimento: "2026-12-10" }),                       // vencida
    l("b", { vencimento: "2026-12-20", valor: 250.5 }),         // a vencer
    l("c", { status: "pago_parcial", valor: 300, vencimento: "2026-12-20" }),
    l("d", { status: "pago", valor: 80 }),
    l("e", { status: "cancelado", valor: 999 }),
  ];
  const baixas = [{ lancamento_id: "c", valor: 100 }, { lancamento_id: "d", valor: 80 }];

  it("agrupa por situação e soma o que está em aberto", () => {
    const r = montarRelatorio(lista, baixas, opcoes);
    expect(r.grupos.map((g) => [g.chave, g.itens.length, g.totalCentavos])).toEqual([
      ["vencido", 1, 10000], ["aberto", 1, 25050], ["parcial", 1, 20000], ["pago", 1, 8000], ["cancelado", 1, 99900],
    ]);
    expect(r.resumo.map((q) => q.valorCentavos)).toEqual([55050, 10000, 18000, 73050]);
  });

  it("usa a mesma seleção da tela (sem canceladas quando não filtra situação)", () => {
    const s = selecionarLancamentos(lista, { referencia: "mes", mes: "2026-12" }, "2026-12-15");
    expect(s.lancamentos.map((x) => x.id)).toEqual(["a", "d", "b", "c"]);
    expect(selecionarLancamentos(lista, { referencia: "todos", status: "vencido" }, "2026-12-15").lancamentos.map((x) => x.id)).toEqual(["a"]);
    expect(selecionarLancamentos(lista, { referencia: "mes", mes: "2026-12", status: "em_aberto" }, "2026-12-15").lancamentos.map((x) => x.id)).toEqual(["a", "b", "c"]);
  });

  it("gera um PDF", async () => {
    const bytes = await gerarPdfRelatorioLancamentos(montarRelatorio(lista, baixas, opcoes), { timbrado: null, fontes: null });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });
});
