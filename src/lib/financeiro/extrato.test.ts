import { describe, expect, it } from "vitest";
import { centavosDe, conferirConciliacao, conferirSaldos, descricaoSugerida, lerExtratoInter, lerExtratoSicoob, lerOFX, sugestoesPagos, sugestoes, triagemConciliacao, type LancamentoAberto } from "./extrato";

const OFX = `OFXHEADER:100
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKACCTFROM><BANKID>077<ACCTID>20527527</BANKACCTFROM>
<BANKTRANLIST><DTSTART>20260901<DTEND>20260930
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260901120000<TRNAMT>-242.00<FITID>A1<MEMO>PIX ENVIADO FULANO</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20260902<TRNAMT>20000.00<FITID>A2<MEMO>PIX RECEBIDO</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260902<TRNAMT>-10.20<MEMO>TARIFA</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260902<TRNAMT>-10.20<MEMO>TARIFA</STMTTRN>
</BANKTRANLIST><LEDGERBAL><BALAMT>41181.68<DTASOF>20260930</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

const INTER = `SACRA EXEMPLO LTDA
CPF/CNPJ: 00.000.000/0001-00, Instituição: Banco Inter, Agência: 0001-9, Conta: 1234567-8
Período: 01/09/2026 a 30/09/2026

 1 de Setembro de 2026 Saldo do dia: R$ 958,00
 Pix enviado: "Cp :1-Fulano"                                                  -R$ 242,00                    R$ 958,00

 2 de Setembro de 2026 Saldo do dia: R$ 20.958,00
 Pix recebido: "Cp :2-Cliente"                                     R$ 20.000,00                    R$ 20.958,00
 Pix enviado: "Cp :1-Fulano"                                                  -R$ 242,00                    R$ 20.716,00
 Pix enviado: "Cp :1-Fulano"                                                  -R$ 242,00                    R$ 20.474,00
`;

describe("leitura de extratos", () => {
  it("lê OFX, com chave própria para linhas sem FITID repetidas", () => {
    const e = lerOFX(OFX);
    expect(e.conta).toBe("20527527");
    expect(e.linhas.map((l) => l.valorCentavos)).toEqual([-24200, 2000000, -1020, -1020]);
    expect(new Set(e.linhas.map((l) => l.chave)).size).toBe(4);
    expect(e.saldo).toEqual({ valorCentavos: 4118168, data: "2026-09-30" });
    expect(() => lerOFX("qualquer coisa")).toThrow(/OFX/);
  });
  it("lê o PDF do Inter e confere os saldos", () => {
    const e = lerExtratoInter(INTER);
    expect(e.conta).toBe("1234567-8");
    expect(e.inicio).toBe("2026-09-01");
    expect(e.linhas).toHaveLength(4);
    expect(e.linhas[1]).toMatchObject({ data: "2026-09-02", valorCentavos: 2000000 });
    expect(e.linhas[2].chave).not.toBe(e.linhas[3].chave);
    expect(e.saldo?.valorCentavos).toBe(2047400);
    expect(conferirSaldos(120000, e.linhas, 2047400)).toBe(true);
    expect(conferirSaldos(120000, e.linhas.slice(1), 2047400)).toBe(false);
  });
  it("converte valores", () => {
    expect(centavosDe("1.234,56")).toBe(123456);
    expect(centavosDe("-10.20")).toBe(-1020);
    expect(centavosDe("abc")).toBeNaN();
  });
});

describe("conciliação", () => {
  const abertos: LancamentoAberto[] = [
    { id: "a", tipo: "despesa", descricao: "Condomínio sala", pessoa: "Condominio do Edificio Fusion", vencimento: "2026-09-05", saldoCentavos: 113431 },
    { id: "b", tipo: "despesa", descricao: "Outra conta", pessoa: null, vencimento: "2026-09-04", saldoCentavos: 113431 },
    { id: "c", tipo: "receita", descricao: "Comissão", pessoa: null, vencimento: "2026-09-04", saldoCentavos: 113431 },
    { id: "d", tipo: "despesa", descricao: "Muito antiga", pessoa: null, vencimento: "2026-01-04", saldoCentavos: 113431 },
  ];
  it("sugere pelo valor exato, prioriza o nome e nunca mistura receita com despesa", () => {
    const s = sugestoes({ data: "2026-09-04", valorCentavos: -113431, descricao: 'Pagamento efetuado: "CONDOMINIO DO EDIFICIO FUSION"' }, abertos);
    expect(s.map((x) => x.lancamento.id)).toEqual(["a", "b"]);
  });
  it("bloqueia criação em lote quando há possível lançamento já existente", () => {
    const linha = { data: "2026-09-04", valorCentavos: -113431, descricao: "Pagamento condomínio Fusion" };
    const triagem = triagemConciliacao(linha, abertos);
    expect(triagem.situacao).toBe("correspondencia");
    expect(triagem.quantidade).toBeGreaterThan(0);
  });
  it("coloca aplicações, resgates e faturas em revisão individual", () => {
    const l = (descricao: string) => triagemConciliacao({ data: "2026-09-04", valorCentavos: -250000, descricao }, []);
    expect(l("Aplicação CDB")).toMatchObject({ situacao: "revisar" });
    expect(l("Pagamento da fatura do cartão")).toMatchObject({ situacao: "revisar" });
    expect(l("Resgate de aplicação")).toMatchObject({ situacao: "revisar" });
    expect(l("Pix enviado ao fornecedor")).toMatchObject({ situacao: "sem_correspondencia" });
  });
  it("não considera receita candidata de despesa nem título muito antigo", () => {
    expect(triagemConciliacao({ data: "2026-09-04", valorCentavos: 113431, descricao: "Pix recebido" }, abertos).situacao).toBe("correspondencia");
    expect(triagemConciliacao({ data: "2026-11-04", valorCentavos: -113431, descricao: "Pagamento Novo" }, abertos).situacao).toBe("sem_correspondencia");
  });
  it("só fecha com a soma exata", () => {
    expect(conferirConciliacao(-113431, [{ tipo: "despesa", saldoCentavos: 113431 }])).toBeNull();
    expect(conferirConciliacao(-113431, [{ tipo: "receita", saldoCentavos: 113431 }])).toMatch(/não se misturam/);
    expect(conferirConciliacao(-113431, [{ tipo: "despesa", saldoCentavos: 100000 }])).toMatch(/não bate/);
    expect(conferirConciliacao(-1, [])).toMatch(/ao menos/);
  });
  it("limpa a descrição sugerida", () => {
    expect(descricaoSugerida('Pix enviado: "Cp :33264668-Gabriel Sousa"')).toBe("Gabriel Sousa (Pix enviado)");
    expect(descricaoSugerida('Pagamento efetuado: "REALMATE TECNOLOGIA LTDA"')).toBe("REALMATE TECNOLOGIA LTDA (Pagamento efetuado)");
  });
});

describe("extrato do Sicoob (PDF)", () => {
  const texto = [
    "11/12/2026            EXTRATO CONTA CORRENTE         12:54:19",
    "CONTA: 13.362-0 / EMPRESA FICTICIA LTDA",
    "PERÍODO: 01/11/2026 - 30/11/2026",
    "DATA    HISTÓRICO                                       VALOR",
    "30/11   SALDO DO DIA                                   995,05C",
    "30/11   TARIFA COBRANÇA                                  4,95D",
    "        DOC.: 1876004",
    "03/11   SALDO DO DIA                                 1.000,00C",
    "03/11   PIX EMIT.OUTRA IF                              200,00D",
    "        Pix enviado",
    "        Fulano de Tal",
    "        ***.111.222-**",
    "        DOC.: Pix",
    "\f03/11   CRÉD.LIQ.COBRANÇA                            1.000,00C",
    "        DOC.: 1837410",
    "30/10   SALDO BLOQ.ANTERIOR                               0,00*",
    "30/10   SALDO ANTERIOR                                 200,00C",
    "                         RESUMO",
    "(+) SALDO EM CONTA:                                 995,05C",
  ].join("\n");
  it("lê os movimentos em ordem cronológica, sem as linhas de saldo", () => {
    const e = lerExtratoSicoob(texto);
    expect(e.conta).toBe("13.362-0");
    expect(e.inicio).toBe("2026-11-01");
    expect(e.fim).toBe("2026-11-30");
    expect(e.linhas.map((l) => [l.chave, l.valorCentavos])).toEqual([
      ["sicoob|2026-11-03|1|100000", 100000],
      ["sicoob|2026-11-03|2|-20000", -20000],
      ["sicoob|2026-11-30|1|-495", -495],
    ]);
    expect(e.linhas[1].descricao).toBe("PIX EMIT.OUTRA IF · Pix enviado · Fulano de Tal · ***.111.222-**");
    expect(e.linhas[2].descricao).toBe("TARIFA COBRANÇA · DOC.: 1876004");
    expect(e.saldoAnterior).toBe(20000);
    expect(e.saldo?.valorCentavos).toBe(99505);
    expect(conferirSaldos(e.saldoAnterior!, e.linhas, e.saldo!.valorCentavos)).toBe(true);
  });
  it("recusa texto sem período", () => {
    expect(() => lerExtratoSicoob("qualquer coisa")).toThrow();
  });
});

describe("pagamentos já lançados (sem extrato)", () => {
  const pagos = [
    { baixaId: "b1", tipo: "despesa", descricao: "Diária de Limpeza", pessoa: "Robelha Pereira de Souza", data: "2026-11-11", valorCentavos: 21000 },
    { baixaId: "b2", tipo: "despesa", descricao: "Diária de Limpeza", pessoa: "Robelha Pereira de Souza", data: "2026-11-18", valorCentavos: 21000 },
    { baixaId: "b3", tipo: "despesa", descricao: "Outra coisa", pessoa: null, data: "2026-11-10", valorCentavos: 21000 },
    { baixaId: "b4", tipo: "receita", descricao: "Comissão", pessoa: null, data: "2026-11-10", valorCentavos: 21000 },
    { baixaId: "b5", tipo: "despesa", descricao: "Diária", pessoa: "Robelha", data: "2026-10-01", valorCentavos: 21000 },
  ];
  it("só sugere mesmo sentido e valor, até 20 dias, nome parecido e data mais perto primeiro", () => {
    const s = sugestoesPagos({ data: "2026-11-17", valorCentavos: -21000, descricao: 'Pix enviado: "Cp :18236120-Robelha Pereira de Souza"' }, pagos);
    expect(s.map((x) => x.pago.baixaId)).toEqual(["b2", "b1", "b3"]);
  });
  it("não sugere valor diferente", () => {
    expect(sugestoesPagos({ data: "2026-11-17", valorCentavos: -21001, descricao: "x" }, pagos)).toEqual([]);
  });
});
