import { describe, expect, it } from "vitest";
import { filtrarFinanciamentos, lerFiltro, montarItem, progressoChecklists, resumoFinanciamentos, type LinhaFinanciamento } from "./meus-financiamentos";

const base: LinhaFinanciamento = {
  id: "p1", numero_processo: "PROC-1", status: "ativo", valor_financiado: "250000.00", modalidade_financiamento: "mcmv",
  numero_proposta_contrato: null, data_assinatura: null, data_final_contrato: null, responsavel_id: "u1",
  comprador: { nome: "Ana" }, bancos: { nome: "Caixa" }, imoveis: { endereco: "QE 1" }, usuarios: { nome: "Jefté" },
  etapas: [
    { id: "e2", nome: "Avaliação", status: "pendente", data_prevista: "2026-12-20", data_realizada: null, ordem: 2 },
    { id: "e1", nome: "Análise de crédito", status: "concluida", data_prevista: "2026-12-01", data_realizada: "2026-12-01", ordem: 1 },
  ],
};
const hoje = "2026-12-10";

describe("meus financiamentos", () => {
  it("monta o cartão com etapa atual, próximo prazo e modalidade", () => {
    const i = montarItem(base, hoje);
    expect(i.cliente).toBe("Ana");
    expect(i.modalidade).toBe("Minha Casa Minha Vida (MCMV)");
    expect(i.valorFinanciado).toBe(250000);
    expect(i.resumo.atual?.nome).toBe("Avaliação");
    expect(i.resumo.proximo?.prevista).toBe("2026-12-20");
    expect(i.resumo.etapaVencida).toBe(false);
  });
  it("aponta prazo vencido só em processo em andamento", () => {
    const vencido = { ...base, id: "p2", etapas: [{ id: "x", nome: "Registro", status: "pendente", data_prevista: "2026-12-05", data_realizada: null, ordem: 1 }] };
    expect(montarItem(vencido, hoje).resumo.etapaVencida).toBe(true);
    expect(montarItem({ ...vencido, status: "concluido" }, hoje).resumo.etapaVencida).toBe(false);
  });
  it("filtra e ordena os vencidos primeiro", () => {
    const itens = [
      montarItem(base, hoje),
      montarItem({ ...base, id: "p2", comprador: { nome: "Bia" }, etapas: [{ id: "x", nome: "Registro", status: "pendente", data_prevista: "2026-12-05", data_realizada: null, ordem: 1 }] }, hoje),
      montarItem({ ...base, id: "p3", status: "concluido" }, hoje),
    ];
    expect(filtrarFinanciamentos(itens, "andamento").map((i) => i.id)).toEqual(["p2", "p1"]);
    expect(filtrarFinanciamentos(itens, "vencidos").map((i) => i.id)).toEqual(["p2"]);
    expect(filtrarFinanciamentos(itens, "concluidos").map((i) => i.id)).toEqual(["p3"]);
    expect(resumoFinanciamentos(itens)).toEqual({ andamento: 2, vencidos: 1, valorEmAndamento: 500000, concluidos: 1 });
  });
  it("lê o filtro com padrão em andamento", () => {
    expect(lerFiltro("vencidos")).toBe("vencidos");
    expect(lerFiltro("qualquer")).toBe("andamento");
  });
  it("conta o checklist só com itens que ainda existem", () => {
    const de = progressoChecklists(["a", "b", "c"], [{ processo_id: "p1", item_id: "a" }, { processo_id: "p1", item_id: "z" }, { processo_id: "p1", item_id: "a" }]);
    expect(de("p1")).toEqual({ feitos: 1, total: 3 });
    expect(de("p9")).toEqual({ feitos: 0, total: 3 });
    expect(progressoChecklists([], [])("p1")).toBeNull();
  });
});
