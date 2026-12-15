import { describe, expect, it } from "vitest";
import { ABAS_CONTRATO, abaDaAncoraContrato } from "./contrato-abas";

describe("navegação do contrato de locação", () => {
  it("abre a visão geral sem uma âncora válida", () => {
    expect(abaDaAncoraContrato("")).toBe("resumo");
    expect(abaDaAncoraContrato("#inexistente")).toBe("resumo");
  });
  it("preserva todos os links antigos, inclusive destinos secundários", () => {
    expect(abaDaAncoraContrato("#resumo-contrato")).toBe("resumo");
    expect(abaDaAncoraContrato("#contas-contrato")).toBe("encargos");
    expect(abaDaAncoraContrato("#condominio-contrato")).toBe("encargos");
    expect(abaDaAncoraContrato("#documentos-contrato")).toBe("documentos");
    expect(abaDaAncoraContrato("#emails-contrato")).toBe("documentos");
    expect(abaDaAncoraContrato("#dados-contrato")).toBe("dados");
    expect(abaDaAncoraContrato("#gestao-contrato")).toBe("dados");
    expect(abaDaAncoraContrato("#rescisao-contrato")).toBe("rescisao");
  });
  it("cada destino principal seleciona a própria aba", () => {
    for (const aba of ABAS_CONTRATO) expect(abaDaAncoraContrato("#" + aba.ancora)).toBe(aba.id);
  });
});
