import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { cifrarSenha, decifrarSenha, erroSenha, lerChave } from "./senha-portal";

const chave = randomBytes(32);

describe("senha do portal cifrada", () => {
  it("cifra e decifra; o texto gravado não contém a senha", () => {
    const g = cifrarSenha("Senh@ 123 çã", "contrato-1", chave);
    expect(g.startsWith("v1:")).toBe(true);
    expect(g).not.toContain("Senh@");
    expect(decifrarSenha(g, "contrato-1", chave)).toBe("Senh@ 123 çã");
  });

  it("cada gravação sai diferente (iv aleatório)", () => {
    expect(cifrarSenha("x", "c", chave)).not.toBe(cifrarSenha("x", "c", chave));
  });

  it("não abre em outro contrato, com outra chave ou adulterada", () => {
    const g = cifrarSenha("segredo", "contrato-1", chave);
    expect(() => decifrarSenha(g, "contrato-2", chave)).toThrow();
    expect(() => decifrarSenha(g, "contrato-1", randomBytes(32))).toThrow();
    const partes = g.split(":");
    partes[3] = Buffer.from("outra").toString("base64");
    expect(() => decifrarSenha(partes.join(":"), "contrato-1", chave)).toThrow();
  });

  it("chave precisa ter 32 bytes", () => {
    expect(() => lerChave(undefined)).toThrow();
    expect(() => lerChave(Buffer.alloc(16).toString("base64"))).toThrow();
    expect(lerChave(chave.toString("base64")).length).toBe(32);
  });

  it("valida a senha digitada", () => {
    expect(erroSenha("")).toBe("Digite a senha.");
    expect(erroSenha("a".repeat(201))).toContain("200");
    expect(erroSenha("ok")).toBeNull();
  });
});
