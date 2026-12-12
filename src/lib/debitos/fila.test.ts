import { describe, expect, it } from "vitest";
import { acoesDoDebito, resumirUnidade, type ParcelaFila } from "./fila";

const guia = (situacao: string, valor: number): ParcelaFila => ({
  tipo: "iptu_tlp", competencia: "2026-10-01", valor, referencia: "2026", parcela: "6/6", situacao,
});

describe("Fila de inadimplências", () => {
  it.each([["SQS 410", 143.28], ["Square Home", 281.70]])(
    "%s: guia enviada continua em aberto e boleto aparece apenas a recuperar",
    (_imovel, valor) => {
      const estado = { tipo: "iptu_tlp", competencia: "2026-10-01", status: "com_debitos" } as const;
      expect(resumirUnidade([guia("guia_enviada", valor)], [estado], false, false))
        .toMatchObject({ confirmado: true, valorOrigem: valor, valorRecuperar: 0 });
      for (const situacao of ["sacra_paga", "boleto_lancado"]) {
        expect(resumirUnidade([guia(situacao, valor)], [estado], false, false))
          .toMatchObject({ confirmado: false, valorOrigem: 0, valorRecuperar: valor });
      }
      expect(resumirUnidade([guia("recuperado", valor)], [estado], false, false))
        .toMatchObject({ emDia: true, valorOrigem: 0, valorRecuperar: 0 });
    },
  );

  it("não classifica pendência de conferência como dívida", () => {
    expect(resumirUnidade([], [], false, true)).toMatchObject({ confirmado: false, pendente: true, emDia: false });
  });

  it("distingue débito confirmado sem valor de saldo zerado", () => {
    expect(resumirUnidade([], [{ tipo: "condominio", competencia: "2026-12-01", status: "com_debitos" }], false, false))
      .toMatchObject({ confirmado: true, faltaValor: true });
  });

  it("encaminha recuperação na ordem pagamento, boleto e recebimento", () => {
    expect(acoesDoDebito("guia_enviada", true)).not.toContain("boleto_lancado");
    expect(acoesDoDebito("sacra_paga", true)).toEqual(["boleto_lancado"]);
    expect(acoesDoDebito("boleto_lancado", true)).toEqual(["recuperado"]);
  });
});
