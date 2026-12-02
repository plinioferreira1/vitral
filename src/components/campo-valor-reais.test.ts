import { describe, expect, it } from "vitest";
import { mascararValorReais } from "./campo-valor-reais";
import { moedaParaNumero, formatarDecimalMoedaBR } from "@/lib/moeda";

describe("máscara controlada R$ para seleção de imóveis", () => {
  it("preserva reais inteiros durante digitação", () => {
    expect(mascararValorReais("520000")).toBe("520.000");
    expect(moedaParaNumero(mascararValorReais("520000"))).toBe(520000);
    expect(formatarDecimalMoedaBR(520000)).toBe("520.000,00");
  });
  it("aceita centavos brasileiros e colagem de moeda", () => {
    expect(mascararValorReais("R$ 1.230.000,50")).toBe("1.230.000,50");
    expect(moedaParaNumero(mascararValorReais("R$ 1.230.000,50"))).toBe(1230000.5);
  });
  it("limita casas decimais e aceita apagar tudo", () => {
    expect(mascararValorReais("500,123")).toBe("500,12");
    expect(mascararValorReais("")).toBe("");
  });
});
