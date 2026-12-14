import { describe, expect, it } from "vitest";
import { partesPanorama, textoPartesPanorama } from "./partes-panorama";

describe("identificação das partes no início", () => {
  it("mantém os papéis de vendedor e comprador mesmo quando há vários nomes", () => {
    const partes = partesPanorama("venda", { comprador: "Ana / João", vendedor: "Maria / José" });
    expect(partes).toEqual([
      { rotulo: "Vendedor", nome: "Maria / José" },
      { rotulo: "Comprador", nome: "Ana / João" },
    ]);
    expect(textoPartesPanorama(partes)).toBe("Vendedor: Maria / José · Comprador: Ana / João");
  });
  it("identifica ausência de dados sem trocar os papéis", () => {
    expect(partesPanorama("venda", { vendedor: "  ", comprador: "Ana" })).toEqual([
      { rotulo: "Vendedor", nome: "Não informado" }, { rotulo: "Comprador", nome: "Ana" },
    ]);
  });
  it("financiamento é identificado pelo comprador, com vendedor só quando cadastrado", () => {
    expect(partesPanorama("financiamento", { comprador: "Ana" })).toEqual([{ rotulo: "Comprador", nome: "Ana" }]);
    expect(partesPanorama("financiamento", { comprador: "Ana", vendedor: "José" })[1]).toEqual({ rotulo: "Vendedor", nome: "José" });
  });
  it("locação usa locador e locatário, não comprador e vendedor", () => {
    expect(partesPanorama("locacao", { locador: "Maria", locatario: "Ana" })).toEqual([
      { rotulo: "Locador", nome: "Maria" }, { rotulo: "Locatário", nome: "Ana" },
    ]);
  });
});
