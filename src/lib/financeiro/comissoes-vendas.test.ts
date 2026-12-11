import { describe, expect, it } from "vitest";
import { emAberto, filtrar, grupoDe, lerFiltros, totaisEmAberto, type ComissaoVenda } from "./comissoes-vendas";

const c = (o: Partial<ComissaoVenda>): ComissaoVenda => ({
  id: "x", processoId: "p", beneficiario: "B", tipo: "corretor", valorPrevisto: 1000, valorRecebido: null,
  dataPrevista: "2026-12-08", status: "0% pago", parcela: null, ...o,
});

describe("comissões de vendas no financeiro", () => {
  it("agrupa por tipo de beneficiário", () => {
    expect(grupoDe("sacra")).toBe("sacra");
    expect(grupoDe("corretor")).toBe("equipe");
    expect(grupoDe("parceria")).toBe("parceiros");
    expect(grupoDe("externo")).toBe("parceiros");
  });
  it("calcula o que falta", () => {
    expect(emAberto(c({}))).toBe(1000);
    expect(emAberto(c({ status: "50% pago" }))).toBe(500);
    expect(emAberto(c({ status: "50% pago", valorRecebido: 300 }))).toBe(700);
    expect(emAberto(c({ status: "100% pago" }))).toBe(0);
    expect(emAberto(c({ status: "cancelada" }))).toBe(0);
  });
  it("filtra por situação, grupo e mês", () => {
    const lista = [c({ id: "1" }), c({ id: "2", status: "100% pago" }), c({ id: "3", tipo: "sacra", dataPrevista: "2027-01-04" })];
    expect(filtrar(lista, lerFiltros({})).map((x) => x.id)).toEqual(["1", "3"]);
    expect(filtrar(lista, lerFiltros({ situacao: "pagas" })).map((x) => x.id)).toEqual(["2"]);
    expect(filtrar(lista, lerFiltros({ grupo: "sacra" })).map((x) => x.id)).toEqual(["3"]);
    expect(filtrar(lista, lerFiltros({ mes: "2026-12", situacao: "todas" })).map((x) => x.id)).toEqual(["1", "2"]);
    expect(lerFiltros({ mes: "lixo", grupo: "x" })).toEqual({ situacao: "abertas", grupo: "todos", mes: "" });
  });
  it("soma o em aberto por grupo", () => {
    expect(totaisEmAberto([c({ tipo: "sacra" }), c({}), c({ tipo: "parceria", valorPrevisto: 250.5 })])).toEqual({ sacra: 1000, equipe: 1000, parceiros: 250.5 });
  });
});
