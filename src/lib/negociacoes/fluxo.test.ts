import { describe, expect, it } from "vitest";
import {
  descreverFluxo,
  filtrarPorPagamento,
  filtroPagamento,
  formasUsadas,
  lerFluxo,
  resumoFluxo,
  validarFluxo,
  type ItemFluxo,
} from "./fluxo";

const item = (x: Partial<ItemFluxo>): ItemFluxo => ({ tipo: "entrada", valor_centavos: 0, data: null, banco: "", observacao: "", ...x });

describe("validação do fluxo enviado pelo formulário", () => {
  it("aceita vazio e lista válida, limpa textos e descarta linhas em branco", () => {
    expect(validarFluxo("")).toEqual({ fluxo: [] });
    const r = validarFluxo(JSON.stringify([
      { tipo: "entrada", valor_centavos: 10000000, data: "2026-12-10", banco: "ignorado", observacao: "  na assinatura " },
      { tipo: "financiamento", valor_centavos: 40000000, banco: " Caixa " },
      { tipo: "fgts", valor_centavos: 0, observacao: "" },
    ]));
    expect(r).toEqual({ fluxo: [
      { tipo: "entrada", valor_centavos: 10000000, data: "2026-12-10", banco: "", observacao: "na assinatura" },
      { tipo: "financiamento", valor_centavos: 40000000, data: null, banco: "Caixa", observacao: "" },
    ] });
  });
  it("recusa tipo desconhecido, valor quebrado ou negativo, data inválida e JSON quebrado", () => {
    expect(validarFluxo('[{"tipo":"bitcoin","valor_centavos":1}]')).toEqual({ erro: "Linha 1 do fluxo de pagamento: escolha a forma de pagamento." });
    expect("erro" in validarFluxo('[{"tipo":"entrada","valor_centavos":1.5}]')).toBe(true);
    expect("erro" in validarFluxo('[{"tipo":"entrada","valor_centavos":-1}]')).toBe(true);
    expect("erro" in validarFluxo('[{"tipo":"entrada","valor_centavos":1,"data":"2026-02-30"}]')).toBe(true);
    expect("erro" in validarFluxo("{")).toBe(true);
    expect("erro" in validarFluxo('{"tipo":"entrada"}')).toBe(true);
  });
  it("limita a 30 linhas", () => {
    const muitos = Array.from({ length: 31 }, () => ({ tipo: "parcelas", valor_centavos: 100 }));
    expect("erro" in validarFluxo(JSON.stringify(muitos))).toBe(true);
  });
});

describe("leitura do banco", () => {
  it("é tolerante: ignora o que não reconhece", () => {
    expect(lerFluxo(null)).toEqual([]);
    expect(lerFluxo({})).toEqual([]);
    expect(lerFluxo([{ tipo: "fgts", valor_centavos: 5 }, { tipo: "x", valor_centavos: 1 }, "lixo"])).toEqual([item({ tipo: "fgts", valor_centavos: 5 })]);
  });
});

describe("resumo, filtros e textos", () => {
  const fluxo = [item({ tipo: "entrada", valor_centavos: 10000000 }), item({ tipo: "financiamento", valor_centavos: 40000000, banco: "Caixa" })];
  it("soma em centavos e mostra quanto falta ou sobra", () => {
    expect(resumoFluxo(fluxo, 50000000)).toEqual({ total: 50000000, diferenca: 0, fecha: true });
    expect(resumoFluxo(fluxo, 60000000).diferenca).toBe(10000000);
    expect(resumoFluxo(fluxo, 45000000).diferenca).toBe(-5000000);
    expect(resumoFluxo([], 0).fecha).toBe(false);
  });
  it("filtra por forma de pagamento e por negociações sem fluxo", () => {
    const lista = [{ id: "a", fluxo_pagamento: fluxo }, { id: "b", fluxo_pagamento: [] }, { id: "c", fluxo_pagamento: [item({ tipo: "fgts", valor_centavos: 1 })] }];
    expect(filtrarPorPagamento(lista, "financiamento").map((n) => n.id)).toEqual(["a"]);
    expect(filtrarPorPagamento(lista, "fgts").map((n) => n.id)).toEqual(["c"]);
    expect(filtrarPorPagamento(lista, "sem_fluxo").map((n) => n.id)).toEqual(["b"]);
    expect(filtrarPorPagamento(lista, "todos")).toHaveLength(3);
    expect(filtroPagamento("fgts")).toBe("fgts");
    expect(filtroPagamento("drop")).toBe("todos");
  });
  it("descreve o fluxo e lista as formas usadas sem repetir", () => {
    expect(descreverFluxo(fluxo).replace(/\s/g, " ")).toBe("Entrada (recursos próprios) R$ 100.000,00 + Financiamento bancário R$ 400.000,00");
    expect(descreverFluxo([])).toBe("—");
    expect(formasUsadas([...fluxo, item({ tipo: "entrada", valor_centavos: 1 })])).toEqual(["Entrada", "Financiamento"]);
  });
});
