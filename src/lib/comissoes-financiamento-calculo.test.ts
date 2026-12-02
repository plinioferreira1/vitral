import { describe, expect, it } from "vitest";
import { calcularRateioFinanciamento, decimalParaFormulario, formatarMoedaBR, interpretarMoedaBR, interpretarPercentualBR } from "./comissoes-financiamento-calculo";

describe("campos de comissão de financiamento", () => {
  it.each([
    ["R$ 16.560,00", 16560],
    ["16.560,00", 16560],
    ["16560", 16560],
    ["16560.00", 16560],
    ["1.234,56", 1234.56],
    ["0,99", 0.99],
  ])("interpreta %s como %s", (texto, esperado) => {
    expect(interpretarMoedaBR(texto)).toBe(esperado);
  });
  it.each(["-10", "1,234", "abc", "R$ -10,00"])("recusa valor monetário inválido %s", texto => {
    expect(interpretarMoedaBR(texto)).toBeNull();
  });
  it("exibe moeda brasileira e envia decimal do servidor", () => {
    expect(formatarMoedaBR(16560)).toMatch(/16\.560,00/);
    expect(decimalParaFormulario(16560)).toBe("16560.00");
    expect(decimalParaFormulario(null)).toBe("");
  });
  it("aceita percentuais com vírgula", () => {
    expect(interpretarPercentualBR("20,5")).toBe(20.5);
    expect(interpretarPercentualBR("101")).toBeNull();
  });
  it("recalcula o rateio marcado, respeitando a regra vigente", () => {
    expect(calcularRateioFinanciamento({
      comissao_banco: 16560,
      jefte_conduziu: true,
      jefte_captou: false,
      indicador_id: null,
      plinio_percentual: 20,
      indicacao_percentual: 20,
    })).toMatchObject({je:3312,pl:3312,ind:0,sacra:9936,percentual:40});
  });
  it("não inclui participação de Plínio sem condução de Jefté", () => {
    expect(calcularRateioFinanciamento({
      comissao_banco: 16560,
      jefte_conduziu: false,
      jefte_captou: false,
      indicador_id: null,
      plinio_percentual: 20,
      indicacao_percentual: 20,
    })).toMatchObject({je:0,pl:0,sacra:16560,percentual:0});
  });
});
