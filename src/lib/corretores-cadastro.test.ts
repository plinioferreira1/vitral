import { describe, expect, it } from "vitest";
import { acharCorretorPorNome, normalizarNomeCorretor, validarNomeNovoCorretor } from "./corretores-cadastro";

describe("cadastro explícito de corretor/indicador", () => {
  it("recusa nomes curtos ou digitados por engano", () => {
    expect(validarNomeNovoCorretor("ww")).toMatch(/3 letras/);
    expect(validarNomeNovoCorretor("wwww")).toMatch(/engano/);
    expect(validarNomeNovoCorretor("   ")).toMatch(/3 letras/);
    expect(validarNomeNovoCorretor("1234")).toMatch(/3 letras/);
    expect(validarNomeNovoCorretor("x".repeat(121))).toMatch(/120/);
  });
  it("aceita nomes reais, com acento, sobrenome ou empresa", () => {
    expect(validarNomeNovoCorretor("Taylor")).toBeNull();
    expect(validarNomeNovoCorretor("Tiago - Invicta Imobiliária")).toBeNull();
    expect(validarNomeNovoCorretor("Ana")).toBeNull();
  });
  it("reaproveita cadastro existente ignorando acento, maiúsculas e espaços", () => {
    const lista = [{ id: "1", nome: "Plínio" }, { id: "2", nome: "TIAGO - INVICTA IMOBILIARIA" }];
    expect(acharCorretorPorNome(lista, "  plinio ")?.id).toBe("1");
    expect(acharCorretorPorNome(lista, "Tiago - Invicta  Imobiliária")?.id).toBe("2");
    expect(acharCorretorPorNome(lista, "Tiago")).toBeNull();
    expect(normalizarNomeCorretor(" Kátia  Coelho ")).toBe("katia coelho");
  });
});
