import { describe, expect, it } from "vitest";
import { agruparAtribuicoesPorDestinatario, assuntoAtribuicoes } from "../email-atribuicao-grupos";
describe("consolidação de avisos de demandas", () => {
  it("agrupa por empresa e por colaborador", () => {
    const fila = [
      { tenant_id: "a", destinatario_id: "p", titulo: "Uma" },
      { tenant_id: "a", destinatario_id: "q", titulo: "Duas" },
      { tenant_id: "a", destinatario_id: "p", titulo: "Três" },
      { tenant_id: "b", destinatario_id: "p", titulo: "Quatro" },
    ];
    expect(agruparAtribuicoesPorDestinatario(fila).map(g => g.map(x => x.titulo)))
      .toEqual([["Uma", "Três"], ["Duas"], ["Quatro"]]);
  });
  it("preserva o assunto da demanda individual", () => {
    expect(assuntoAtribuicoes([{ titulo: "Contrato" }])).toBe("Nova demanda no VITRAL: Contrato");
  });
  it("indica quantidade quando há mais de uma demanda", () => {
    expect(assuntoAtribuicoes([{ titulo: "A" }, { titulo: "B" }])).toBe("2 novas demandas no VITRAL");
  });
});
