import { describe, expect, it } from "vitest";
import { modalidadeFinanciamento, nomeModalidade } from "./modalidade";

describe("modalidade do financiamento", () => {
  it("aceita só SBPE e MCMV", () => {
    expect(modalidadeFinanciamento("sbpe")).toBe("sbpe");
    expect(modalidadeFinanciamento("mcmv")).toBe("mcmv");
    expect(modalidadeFinanciamento("")).toBeNull();
    expect(modalidadeFinanciamento("SBPE")).toBeNull();
    expect(modalidadeFinanciamento(null)).toBeNull();
  });
  it("mostra o nome por extenso", () => {
    expect(nomeModalidade("mcmv")).toBe("Minha Casa Minha Vida (MCMV)");
    expect(nomeModalidade(null)).toBeUndefined();
  });
});
