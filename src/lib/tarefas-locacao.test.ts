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
            ? { order: () => ({ order: async () => ({ data: tarefas, error: null }) }) }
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
