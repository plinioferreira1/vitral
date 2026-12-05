import { describe, expect, it } from "vitest";
import { planejarLinhaTempo, proximaIntermediaria, sugestoesDisponiveis } from "./linha-tempo";

const existentes = [
  { id: "a", nome: "Contrato Assinado", status: "concluida" },
  { id: "b", nome: "Pagamento do Sinal", status: "pendente" },
  { id: "c", nome: "Trâmites Bancários", status: "pendente" },
];

describe("editar a linha do tempo", () => {
  it("reordena, renomeia, cria e remove", () => {
    const r = planejarLinhaTempo(existentes, [
      { id: "a", nome: "Contrato Assinado" },
      { id: "b", nome: "Sinal  " },
      { nome: "Intermediária – Parcela 01" },
      { nome: "Intermediária – Parcela 02" },
    ]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.plano.manter).toEqual([
      { id: "a", nome: "Contrato Assinado", ordem: 1, renomear: false },
      { id: "b", nome: "Sinal", ordem: 2, renomear: true },
    ]);
    expect(r.plano.criar).toEqual([
      { nome: "Intermediária – Parcela 01", ordem: 3 },
      { nome: "Intermediária – Parcela 02", ordem: 4 },
    ]);
    expect(r.plano.remover).toEqual(["c"]);
  });

  it("não tira etapa concluída nem aceita nomes repetidos, vazios ou ids de fora", () => {
    expect(planejarLinhaTempo(existentes, [{ id: "b", nome: "x" }, { id: "c", nome: "y" }])).toMatchObject({ ok: false, erro: expect.stringContaining("Contrato Assinado") });
    expect(planejarLinhaTempo(existentes, [{ id: "a", nome: "Contrato Assinado" }, { id: "b", nome: "Escritura" }, { id: "c", nome: "escritura" }])).toMatchObject({ ok: false });
    expect(planejarLinhaTempo(existentes, [{ id: "a", nome: "  " }])).toMatchObject({ ok: false, erro: "Dê um nome para todas as etapas." });
    expect(planejarLinhaTempo(existentes, [{ id: "zzz", nome: "Outra" }, { id: "a", nome: "Contrato Assinado" }])).toMatchObject({ ok: false });
    expect(planejarLinhaTempo(existentes, [{ id: "a", nome: "A" }, { id: "a", nome: "B" }])).toMatchObject({ ok: false });
    expect(planejarLinhaTempo(existentes, [])).toMatchObject({ ok: false });
  });

  it("numera a próxima intermediária", () => {
    expect(proximaIntermediaria(["Contrato Assinado"])).toBe("Intermediária – Parcela 01");
    expect(proximaIntermediaria(["Intermediária – Parcela 01", "Intermediaria - parcela 03", "Pagamento de Intermediária"])).toBe("Intermediária – Parcela 04");
    expect(proximaIntermediaria(["Intermediária – Parcela 06 (quitação)"])).toBe("Intermediária – Parcela 07");
  });

  it("sugere só o que falta, sempre com a próxima intermediária", () => {
    const s = sugestoesDisponiveis(["Pagamento do Sinal", "Escritura"]);
    expect(s[0]).toBe("Intermediária – Parcela 01");
    expect(s).not.toContain("Escritura");
    expect(s).toContain("Registro");
  });
});
