import { describe, expect, it } from "vitest";
import { opcoesBancos } from "./bancos";

describe("lista de bancos dos processos", () => {
  it("junta padrão e cadastrados sem repetir grafias", () => {
    const l = opcoesBancos(["-", "BANCO DO BRASIL", "Caixa", "Itau", "Itaú", "Sicredi", "Banco Mercantil"]);
    expect(l).toContain("Banco Mercantil");
    expect(l.filter((n) => n.toLowerCase().startsWith("ita"))).toEqual(["Itaú"]);
    expect(l.filter((n) => n.toLowerCase() === "banco do brasil")).toEqual(["Banco do Brasil"]);
    expect(l).not.toContain("-");
  });

  it("mantém o banco atual do processo mesmo com grafia antiga", () => {
    expect(opcoesBancos([], "Itau")[0]).toBe("Itau");
    expect(opcoesBancos([], "Caixa").filter((n) => n === "Caixa")).toHaveLength(1);
    expect(opcoesBancos([], "-")).toContain("-");
  });
});
