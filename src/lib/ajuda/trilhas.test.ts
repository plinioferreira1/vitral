import { describe, expect, it } from "vitest";
import { montarTrilha } from "./trilhas";
import type { PermissoesUsuario } from "@/lib/permissoes";

const p = (x: Partial<PermissoesUsuario>): PermissoesUsuario => ({
  ehCorretor: false,
  ehSocialMedia: false,
  nivelComAcessoTotal: false,
  podeConfigurar: false,
  temVenda: false,
  temFinanciamento: false,
  temLocacao: false,
  ...x,
});
const hrefs = (nivel: string, x: Partial<PermissoesUsuario>) => montarTrilha(nivel, p(x)).links.map((l) => l.href);

describe("trilha do onboarding", () => {
  it("só mostra telas das áreas que a pessoa tem", () => {
    expect(hrefs("supervisor", { temLocacao: true })).not.toContain("/vendas/negociacoes");
    expect(hrefs("supervisor", { temLocacao: true })).toContain("/locacao?aba=contratos");
    expect(hrefs("supervisor", { temVenda: true })).toContain("/vendas/negociacoes");
    expect(montarTrilha("supervisor", p({ temVenda: true })).nome).toBe("Vendas");
  });
  it("corretor e social media têm trilhas próprias, sem telas operacionais", () => {
    expect(hrefs("corretor", { ehCorretor: true, temVenda: true })).not.toContain("/vendas/negociacoes");
    expect(hrefs("corretor", { ehCorretor: true })).toContain("/minhas-vendas");
    expect(montarTrilha("social_media", p({ ehSocialMedia: true })).nome).toBe("Comunicação");
  });
  it("gestão com todas as áreas recebe no máximo 5 atalhos", () => {
    const t = montarTrilha("diretor", p({ temVenda: true, temLocacao: true, temFinanciamento: true, temPapelCorretor: true }));
    expect(t.nome).toBe("Gestão");
    expect(t.links.length).toBeLessThanOrEqual(5);
  });
});
