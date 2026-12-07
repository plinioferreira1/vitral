import { describe, expect, it } from "vitest";
import { categoriaMotivo, montarMotivoPerda } from "./motivos";

describe("motivos de perda", () => {
  it("monta motivo com e sem detalhe", () => {
    expect(montarMotivoPerda("Financiamento não aprovado", "")).toEqual({ ok: true, texto: "Financiamento não aprovado" });
    expect(montarMotivoPerda("Comprador desistiu", "  achou   longe ")).toEqual({ ok: true, texto: "Comprador desistiu — achou longe" });
  });

  it("exige motivo da lista e detalhe em Outro", () => {
    expect(montarMotivoPerda("qualquer coisa", "")).toMatchObject({ ok: false });
    expect(montarMotivoPerda("Outro", " ")).toMatchObject({ ok: false });
    expect(montarMotivoPerda("Outro", "mudou de cidade")).toEqual({ ok: true, texto: "Outro — mudou de cidade" });
  });

  it("agrupa pela categoria e mantém textos antigos", () => {
    expect(categoriaMotivo("Comprador desistiu — achou longe")).toBe("Comprador desistiu");
    expect(categoriaMotivo("Cliente desistiu do imóvel.")).toBe("Cliente desistiu do imóvel.");
    expect(categoriaMotivo(null)).toBe("Não informado");
  });
});
