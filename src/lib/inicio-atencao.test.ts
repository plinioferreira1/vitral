import { describe, expect, it } from "vitest";
import { financeirosUrgentes, negociacoesUrgentes, prazosUrgentes, totalAtencao } from "./inicio-atencao";

describe("filtros de atenção na gestão", () => {
  it("prioriza prazos vencidos, mantém os próximos 7 dias e conta os vencidos ocultos", () => {
    const cards = [
      { id: "a", cor: "vermelho" as const }, { id: "b", cor: "vermelho" as const },
      { id: "c", cor: "vermelho" as const }, { id: "d", cor: "vermelho" as const },
      { id: "e", cor: "vermelho" as const }, { id: "f", cor: "amarelo" as const },
      { id: "g", cor: "neutro" as const },
    ];
    expect(prazosUrgentes(cards)).toEqual({
      itens: cards.slice(0, 4), total: 6, vencidos: 5, vencidosOcultos: 1, ocultos: 2,
    });
    expect(prazosUrgentes([{ cor: "neutro" }])).toMatchObject({ total: 0, itens: [] });
  });
  it("mostra apenas negociações em andamento atrasadas ou com contato hoje", () => {
    const lista: { situacao: "em_andamento" | "convertida"; data_acompanhamento: string | null }[] = [
      { situacao: "em_andamento", data_acompanhamento: "2026-12-08" },
      { situacao: "em_andamento", data_acompanhamento: "2026-12-09" },
      { situacao: "em_andamento", data_acompanhamento: "2026-12-10" },
      { situacao: "em_andamento", data_acompanhamento: null },
      { situacao: "convertida", data_acompanhamento: "2026-12-01" },
    ];
    expect(negociacoesUrgentes(lista, "2026-12-09")).toEqual(lista.slice(0, 2));
  });
  it("omite financeiro zerado e soma itens pendentes com precisão", () => {
    expect(financeirosUrgentes([{ quantidade: 0 }, { quantidade: 3 }, { quantidade: 1 }]))
      .toEqual([{ quantidade: 3 }, { quantidade: 1 }]);
    expect(totalAtencao({ prazos: 4, financeiro: 3, debitos: 1, negociacoes: 2, tarefas: 5 })).toBe(15);
    expect(totalAtencao({ prazos: 0, financeiro: 0, debitos: 0, negociacoes: 0, tarefas: 0 })).toBe(0);
  });
});
