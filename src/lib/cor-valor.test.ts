import { describe, expect, it } from "vitest";
import { corPorSinal, corPorTipo } from "./cor-valor";

describe("cor dos valores", () => {
  it("verde para crédito, vermelho para débito, neutro para zero", () => {
    expect(corPorSinal(1)).toBe("text-emerald-700");
    expect(corPorSinal(-1)).toBe("text-rose-700");
    expect(corPorSinal(0)).toBe("text-ink");
  });
  it("pelo tipo do lançamento", () => {
    expect(corPorTipo("receita")).toBe("text-emerald-700");
    expect(corPorTipo("despesa")).toBe("text-rose-700");
    expect(corPorTipo("outro")).toBe("text-ink");
  });
});
