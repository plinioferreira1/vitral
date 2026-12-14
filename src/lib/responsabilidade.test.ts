import { describe, expect, it } from "vitest";
import { etapaDaPessoa, indicadoresDaPessoa } from "./responsabilidade";
import type { DashboardIndicadoresDados, DashboardIndicadorItem } from "@/components/dashboard-indicadores";

const item = (id: string, responsavelId: string | null): DashboardIndicadorItem => ({
  id, titulo: id, subtitulo: "", detalhe: "", categoria: "venda", href: `/processos/${id}`, responsavelId,
});
const ind = (itens: DashboardIndicadorItem[]) => ({ valor: itens.length, label: "", descricao: "", itens, tom: "neutro" as const });

describe("o que é da pessoa", () => {
  it("etapa conta quando a pessoa responde pela etapa ou pelo processo", () => {
    expect(etapaDaPessoa({ responsavel_id: "eu" }, { responsavel_id: "outro" }, "eu")).toBe(true);
    expect(etapaDaPessoa({ responsavel_id: "outro" }, { responsavel_id: "eu" }, "eu")).toBe(true);
    expect(etapaDaPessoa({ responsavel_id: "outro" }, { responsavel_id: "outro" }, "eu")).toBe(false);
    expect(etapaDaPessoa({ responsavel_id: null }, null, "eu")).toBe(false);
  });
  it("panorama só com os processos da pessoa, recontando cada indicador", () => {
    const todos: DashboardIndicadoresDados = {
      andamento: ind([item("a", "eu"), item("b", "outro"), item("c", null)]),
      atrasados: ind([item("b", "outro")]),
      venceHoje: ind([item("a", "eu")]),
      venceEmBreve: ind([item("a", "eu"), item("b", "outro")]),
    };
    const meus = indicadoresDaPessoa(todos, "eu");
    expect(meus.andamento.itens.map((i) => i.id)).toEqual(["a"]);
    expect(meus.andamento.valor).toBe(1);
    expect(meus.atrasados.valor).toBe(0);
    expect(meus.venceHoje.valor).toBe(1);
    expect(meus.venceEmBreve.itens.map((i) => i.id)).toEqual(["a"]);
    expect(todos.andamento.valor).toBe(3); // não altera o original
  });
});
