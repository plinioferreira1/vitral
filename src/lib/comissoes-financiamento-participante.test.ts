import { describe, expect, it } from "vitest";
import { filtrarPartes, partesDaPessoa, partesDoRegistro, PARTICIPANTES_FIXOS, resumoPartes, type RegistroComissaoFinanciamento } from "./comissoes-financiamento-participante";

const reg = (o: Partial<RegistroComissaoFinanciamento> = {}): RegistroComissaoFinanciamento => ({
  processo_id: "p1", comissao_banco: 2000, jefte_conduziu: true, jefte_captou: false, jefte_percentual: null, plinio_direto: false,
  indicador_id: null, plinio_percentual: 10, indicacao_percentual: 20, mes_previsao: "2027-01-01",
  banco_recebido: 0, banco_recebido_em: null, jefte_pago: 0, jefte_pago_em: null, plinio_pago: 0, plinio_pago_em: null,
  indicador_pago: 0, indicador_pago_em: null, ...o,
});

describe("partes das comissões de financiamento", () => {
  it("calcula a parte de cada um sobre o líquido após a NF", () => {
    // 2000 − 14% = 1720; Jefté 20% = 344; Plínio 10% = 172
    const partes = partesDoRegistro(reg());
    expect(partes.map((p) => [p.papel, p.previsto, p.situacao])).toEqual([
      ["conducao", 344, "aguardando_banco"], ["gestao", 172, "aguardando_banco"],
    ]);
  });
  it("mostra só a parte da pessoa", () => {
    const registros = [reg(), reg({ processo_id: "p2", jefte_conduziu: false, plinio_direto: false, indicador_id: "c1" })];
    expect(partesDaPessoa(registros, PARTICIPANTES_FIXOS.jefte, new Set()).map((p) => p.processoId)).toEqual(["p1"]);
    expect(partesDaPessoa(registros, "outro", new Set(["c1"])).map((p) => [p.processoId, p.papel, p.previsto])).toEqual([["p2", "indicacao", 344]]);
  });
  it("situação: a apurar, aguardando repasse e paga", () => {
    expect(partesDoRegistro(reg({ comissao_banco: null }))[0]).toMatchObject({ previsto: null, situacao: "apurar" });
    expect(partesDoRegistro(reg({ banco_recebido: 2000 }))[0].situacao).toBe("a_receber");
    expect(partesDoRegistro(reg({ banco_recebido: 2000, jefte_pago: 344 }))[0].situacao).toBe("pago");
  });
  it("não cria parte zerada nem parte da gestão sem condução do Jefté ou repasse direto", () => {
    expect(partesDoRegistro(reg({ jefte_conduziu: false }))).toEqual([]);
    expect(partesDoRegistro(reg({ jefte_conduziu: false, plinio_direto: true })).map((p) => p.papel)).toEqual(["gestao"]);
  });
  it("resume e filtra", () => {
    const partes = [...partesDoRegistro(reg({ banco_recebido: 2000, jefte_pago: 344 })), ...partesDoRegistro(reg({ processo_id: "p2", comissao_banco: null }))];
    expect(resumoPartes(partes)).toEqual({ aReceber: 172, recebido: 344, aApurar: 2 });
    expect(filtrarPartes(partes, "pagas")).toHaveLength(1);
    expect(filtrarPartes(partes, "a_receber")).toHaveLength(1);
    expect(filtrarPartes(partes, "apurar")).toHaveLength(2);
  });
});
