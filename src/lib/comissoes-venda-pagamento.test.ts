import { describe, expect, it } from "vitest";
import { dataPagamentoValida, saldoComissao } from "./comissoes-venda-pagamento";

describe("registro simples de pagamento de comissão", () => {
  it("aceita data efetiva válida digitada pelo usuário", () => {
    expect(dataPagamentoValida("2026-12-10")).toBe(true);
    expect(dataPagamentoValida("2027-02-28")).toBe(true);
    expect(dataPagamentoValida("2028-02-29")).toBe(true);
  });
  it("rejeita data inválida, impossível ou texto arbitrário", () => {
    for (const data of ["10/12/2026", "2026-02-29", "2026-13-10", "2026-12-32", "", "amanhã"]) {
      expect(dataPagamentoValida(data)).toBe(false);
    }
  });
  it("preenche corretamente o saldo e evita erros de centavos", () => {
    expect(saldoComissao(10780, null)).toBe(10780);
    expect(saldoComissao(10560, 3500.20)).toBe(7059.8);
    expect(saldoComissao(10.3, 7.2)).toBe(3.1);
    expect(saldoComissao(660, 660)).toBe(0);
  });
});
