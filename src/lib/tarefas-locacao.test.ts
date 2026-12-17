import { format } from "date-fns";
import { ocorrenciasDaTarefa, proximaOcorrenciaLocacao } from "./tarefas-recorrentes";
import { describe, expect, it } from "vitest";
import { carregarTarefasLocacao } from "./tarefas-locacao";

function banco() {
  const tarefas = [
    { id: "mensal", nome: "Conferir guia", tipo_regra: "dia_fixo", dia_fixo: 15, periodicidade: "mensal" },
    { id: "semanal", nome: "Alinhar equipe", tipo_regra: "toda_segunda", dia_fixo: null, periodicidade: "semanal" },
  ];
  const status = [
    { id: "s1", tarefa_id: "semanal", competencia: "2026-12-07", concluida: true },
    { id: "s2", tarefa_id: "mensal", competencia: "2026-12-01", concluida: true },
  ];
  return {
    from(tabela: string) {
      return {
        select() {
          return tabela === "tarefas_mensais"
            ? { order: () => ({ order: async () => ({ data: tarefas, error: null }) }), not: async () => ({ data: [], error: null }) }
            : { in: () => ({ in: async () => ({ data: status, error: null }) }) };
        },
      };
    },
  } as unknown as Parameters<typeof carregarTarefasLocacao>[0];
}

describe("tarefas de Locação", () => {
  it("usa a mesma ocorrência e conclusão na visão diária e no mês", async () => {
    const hoje = await carregarTarefasLocacao(banco(), "2026-12-15", "dia");
    const mes = await carregarTarefasLocacao(banco(), "2026-12-01", "mes");
    expect(hoje).toEqual(mes.filter(t => t.data === "2026-12-15"));
    expect(hoje).toEqual([expect.objectContaining({ tarefaId: "mensal", competencia: "2026-12-01", concluida: true })]);
  });

  it("uma segunda-feira concluída não encerra o lembrete da semana seguinte", async () => {
    const hoje = "2026-12-15";
    const mes = await carregarTarefasLocacao(banco(), hoje, "mes");
    expect(mes.filter(t => !t.concluida && t.data <= hoje)).toEqual([
      expect.objectContaining({ tarefaId: "semanal", competencia: "2026-12-14" }),
    ]);
  });
});

describe("calendário preservado nas demandas recorrentes", () => {
  it("pula o feriado de janeiro sem trocar a competência mensal", () => {
    const regra = { id: "reajustes", nome: "Verificar reajustes e renovações", tipo_regra: "primeiro_dia_util", dia_fixo: null, periodicidade: "mensal" } as const;
    const datas = ocorrenciasDaTarefa(regra, new Date(2027, 0, 1))
      .map(({ data, competencia }) => ({ data: format(data, "yyyy-MM-dd"), competencia }));
    expect(datas).toEqual([{ data: "2027-01-04", competencia: "2027-01-01" }]);
    const proxima = proximaOcorrenciaLocacao(regra, "2027-01-01");
    expect(proxima && format(proxima.data, "yyyy-MM-dd")).toBe("2027-01-04");
  });

  it("mantém a primeira segunda-feira de cada mês", () => {
    const regra = { id: "1", nome: "Feedback", tipo_regra: "primeira_segunda", dia_fixo: null, periodicidade: "mensal" } as const;
    const primeira = proximaOcorrenciaLocacao(regra, "2026-12-01");
    expect(primeira && format(primeira.data, "yyyy-MM-dd")).toBe("2026-12-07");
    const proxima = proximaOcorrenciaLocacao(regra, "2026-12-08");
    expect(proxima && format(proxima.data, "yyyy-MM-dd")).toBe("2027-01-04");
  });

  it("mantém o dia fixo antecipado quando cai no fim de semana", () => {
    const regra = { id: "2", nome: "Conferência", tipo_regra: "dia_fixo", dia_fixo: 15, periodicidade: "mensal" } as const;
    const ocorrencia = proximaOcorrenciaLocacao(regra, "2026-11-01");
    expect(ocorrencia && format(ocorrencia.data, "yyyy-MM-dd")).toBe("2026-11-13");
  });
});
