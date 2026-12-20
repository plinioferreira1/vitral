import { describe, expect, it } from "vitest";
import { dadosRegistro } from "./registro";

function form(fields: Record<string, string>) {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("dados do registro", () => {
  it("grava o acesso do 2º Ofício sem substituir o selo", () => {
    expect(dadosRegistro(form({ cartorio_registro: "2", numero_registro: " SEL123 ", protocolo_acesso_registro: " 000987 " })))
      .toEqual({ cartorio_registro: "2", numero_registro: "SEL123", protocolo_acesso_registro: "000987" });
  });
  it("não grava o acesso em outros ofícios e aceita campo vazio", () => {
    expect(dadosRegistro(form({ cartorio_registro: "1", protocolo_acesso_registro: "000987" })))
      .toMatchObject({ cartorio_registro: "1", protocolo_acesso_registro: null });
    expect(dadosRegistro(form({ cartorio_registro: "", protocolo_acesso_registro: "000987" })))
      .toMatchObject({ cartorio_registro: null, protocolo_acesso_registro: null });
  });
  it("rejeita ofício desconhecido ou protocolo inválido", () => {
    expect(dadosRegistro(form({ cartorio_registro: "10" }))).toBeNull();
    expect(dadosRegistro(form({ cartorio_registro: "2", protocolo_acesso_registro: "0".repeat(101) }))).toBeNull();
  });
  it("preserva o código cadastrado quando o novo campo fica em branco", () => {
    expect(dadosRegistro(form({ cartorio_registro: "2", protocolo_acesso_registro: "" })))
      .not.toHaveProperty("protocolo_acesso_registro");
  });
  it("não altera os campos novos se o formulário antigo estiver aberto", () => {
    expect(dadosRegistro(form({ numero_registro: "SEL123" }))).toEqual({ numero_registro: "SEL123" });
  });
});
