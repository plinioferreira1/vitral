import { describe, expect, it } from "vitest";
import { formatarCep, formatarCpfCnpj, formatarTelefone } from "./mascaras";
describe("máscaras cadastrais", () => {
  it("aplica CEP, inclusive durante digitação", () => {
    expect(formatarCep("71010207")).toBe("71010-207");
    expect(formatarCep("710")).toBe("710");
    expect(formatarCep("710102079999")).toBe("71010-207");
  });
  it("mantém documentos e telefones já utilizados", () => {
    expect(formatarCpfCnpj("56368054115")).toBe("563.680.541-15");
    expect(formatarTelefone("61999998888")).toBe("(61) 99999-8888");
  });
});
