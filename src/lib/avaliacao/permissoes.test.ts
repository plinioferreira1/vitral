import { describe, expect, it } from "vitest";
import { AVALIACOES_ATIVAS, podeAcessarModulo } from "./permissoes";

describe("pausa operacional das avaliações", () => {
  const niveis = ["diretor", "gerente", "supervisor", "auxiliar", "gerente_locacao", "corretor", "social_media"];
  it("bloqueia todos durante a pausa, inclusive a gestão e corretores", () => {
    expect(AVALIACOES_ATIVAS).toBe(false);
    for (const nivel of niveis) expect(podeAcessarModulo(nivel)).toBe(false);
  });
  it("preserva as regras anteriores para quando o módulo for reativado", () => {
    for (const nivel of ["diretor", "gerente", "corretor"]) expect(podeAcessarModulo(nivel, true)).toBe(true);
    for (const nivel of ["supervisor", "auxiliar", "gerente_locacao", "social_media"]) expect(podeAcessarModulo(nivel, true)).toBe(false);
  });
});
