import { describe, expect, it } from "vitest";
import { calcularComissaoAutomatica, calcularRateioFinanciamento, decimalParaFormulario, formatarMoedaBR, interpretarMoedaBR, interpretarPercentualBR } from "./comissoes-financiamento-calculo";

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
    })).toMatchObject({bruto:16560,descontoNf:2318.4,liquido:14241.6,je:2848.32,pl:2848.32,ind:0,sacra:8544.96,percentual:40});
  });
  it("não inclui participação de Plínio sem condução de Jefté", () => {
    expect(calcularRateioFinanciamento({
      comissao_banco: 16560,
      jefte_conduziu: false,
      jefte_captou: false,
      indicador_id: null,
      plinio_percentual: 20,
      indicacao_percentual: 20,
    })).toMatchObject({je:0,pl:0,sacra:14241.6,percentual:0});
  });
});

describe("regras de comissão bancária", () => {
  it("aplica 1% para Itaú", () => {
    expect(calcularComissaoAutomatica("Itaú", 1656000, null)).toBe(16560);
  });
  it("aplica 0,8% sem limite para CAIXA SBPE", () => {
    expect(calcularComissaoAutomatica("Caixa", 400000, "sbpe")).toBe(3200);
  });
  it("limita MCMV a R$ 2 mil", () => {
    expect(calcularComissaoAutomatica("CAIXA", 400000, "mcmv")).toBe(2000);
    expect(calcularComissaoAutomatica("CAIXA", 198400, "mcmv")).toBe(1587.20);
  });
  it("não adivinha modalidade CAIXA", () => {
    expect(calcularComissaoAutomatica("Caixa", 292000, null)).toBeNull();
  });
  it("não calcula banco sem regra", () => {
    expect(calcularComissaoAutomatica("Banco não informado", 300000, null)).toBeNull();
  });
  it("permite Jefté com 50% excepcional sobre o líquido, sem somar 20 + 25", () => {
    expect(calcularRateioFinanciamento({
      comissao_banco: 2000,
      jefte_conduziu: true,
      jefte_captou: true,
      jefte_percentual: 50,
      indicador_id: null,
      plinio_percentual: 10,
      indicacao_percentual: 20,
    })).toMatchObject({bruto:2000,descontoNf:280,liquido:1720,je:860,pl:172,ind:0,sacra:688,percentual:60});
  });
});

describe("participação própria do Plínio", () => {
  it("permite repasse sem condução de Jefté somente mediante escolha explícita", () => {
    const base = {
      comissao_banco: 2000, jefte_conduziu: false, jefte_captou: false,
      indicador_id: null, plinio_percentual: 100, indicacao_percentual: 20,
    };
    expect(calcularRateioFinanciamento(base).pl).toBe(0);
    expect(calcularRateioFinanciamento({ ...base, plinio_direto: true }))
      .toMatchObject({liquido:1720,je:0,pl:1720,ind:0,sacra:0,percentual:100});
  });
});

describe("indicação sem Jefté", () => {
  it("calcula 20% do indicador em financiamento conduzido por Plínio", () => {
    const v = calcularRateioFinanciamento({
      comissao_banco: 2240,
      jefte_conduziu: false,
      jefte_captou: false,
      plinio_direto: true,
      indicador_id: "indicador-valido",
      plinio_percentual: 10,
      indicacao_percentual: 20,
    });
    expect(v).toMatchObject({
      bruto: 2240, descontoNf: 313.60, liquido: 1926.40,
      je: 0, pl: 192.64, ind: 385.28, sacra: 1348.48, percentual: 30,
    });
  });
  it("permite indicação isolada sem condução por Jefté", () => {
    const v = calcularRateioFinanciamento({
      comissao_banco: 2000, jefte_conduziu: false, jefte_captou: false,
      indicador_id: "indicador-valido", plinio_percentual: 10,
      indicacao_percentual: 20,
    });
    expect(v).toMatchObject({ liquido: 1720, je: 0, pl: 0, ind: 344, sacra: 1376 });
  });
});
