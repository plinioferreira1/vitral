import { describe, it, expect } from "vitest";
import { competenciaComReferencia, descricaoComReferencia, regraReferenciaDespesa } from "./referencia-recorrente";

describe("referências mensais de despesas recorrentes", () => {
  it("salário de dezembro pago em janeiro aponta dezembro do ano anterior", () => {
    const regra = regraReferenciaDespesa("Salário - Ref. 11/2026");
    expect(regra).toBe("mes_anterior");
    expect(descricaoComReferencia("Salário - Ref. 11/2026", "2027-01-01", regra)).toBe("Salário - Ref. 12/2026");
    expect(competenciaComReferencia("2027-01-01", regra)).toBe("2026-12-01");
  });
  it("salário pago em dezembro é referente a novembro", () => {
    expect(descricaoComReferencia("Salário - Ref. 11/2026", "2026-12-01", "mes_anterior")).toBe("Salário - Ref. 11/2026");
  });
  it("vale-alimentação e transporte correspondem ao mês do vencimento", () => {
    expect(descricaoComReferencia("Vale-Alimentação - Ref. 12/2026", "2027-01-01", "mes_atual")).toBe("Vale-Alimentação - Ref. 01/2027");
    expect(descricaoComReferencia("Vale-Transporte – Selton", "2027-02-01", "mes_atual")).toBe("Vale-Transporte – Selton - Ref. 02/2027");
    expect(competenciaComReferencia("2027-02-01", "mes_atual")).toBe("2027-02-01");
  });
  it("categoria detecta vale-transporte mesmo em descrição genérica", () => {
    expect(regraReferenciaDespesa("Referência - 12/2026", "Vale-Transporte")).toBe("mes_atual");
    expect(descricaoComReferencia("Referência - 12/2026", "2027-01-01", "mes_atual")).toBe("Referência - 01/2027");
  });
  it("não altera outras despesas", () => {
    expect(regraReferenciaDespesa("Ajuda de Custo - 11/2026", "Salários e Ordenados")).toBeNull();
    expect(regraReferenciaDespesa("Comissões de Locação - 11/2026", "Comissões de Corretores Internos")).toBeNull();
    expect(regraReferenciaDespesa("Aluguel comercial", "Aluguel")).toBeNull();
    expect(descricaoComReferencia("Aluguel comercial", "2027-01-01", null)).toBe("Aluguel comercial");
  });
});
