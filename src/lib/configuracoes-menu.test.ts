import { describe, expect, it } from "vitest";
import { filtrarConfiguracoes, GRUPOS_CONFIGURACOES, ROTAS_CONFIGURACAO } from "./configuracoes-menu";

const hrefs = (busca: string, ehDiretor = true) => filtrarConfiguracoes(busca, { ehDiretor }).flatMap((g) => g.links).map((l) => l.href);

describe("descoberta das configurações", () => {
  it("encontra rótulos sem exigir acentos ou maiúsculas", () => {
    expect(hrefs(" USUARIOS ")).toEqual(["/membros"]);
    expect(hrefs("email")).toEqual(["/financeiro/configuracoes-email"]);
    expect(hrefs("e-mail")).toEqual(["/financeiro/configuracoes-email"]);
  });
  it("encontra pela descrição, por sinônimos e combinando palavras", () => {
    expect(hrefs("jornada")).toEqual(["/dp/configuracoes"]);
    expect(hrefs("financeiro categorias")).toEqual(["/financeiro/categorias"]);
    expect(hrefs("ponto")).toContain("/dp");
    expect(hrefs("onboarding")).toEqual(["/onboarding-corretor"]);
  });
  it("a Central de desenvolvimento só aparece para diretores", () => {
    expect(hrefs("", true)).toContain("/desenvolvimento");
    expect(hrefs("", false)).not.toContain("/desenvolvimento");
  });
  it("poucos grupos, destino único e nenhuma rota de operação", () => {
    expect(GRUPOS_CONFIGURACOES.length).toBeLessThanOrEqual(4);
    const destinos = GRUPOS_CONFIGURACOES.flatMap((g) => g.links.map((l) => l.href));
    expect(new Set(destinos).size).toBe(destinos.length);
    expect(destinos).not.toContain("/financeiro/contas-a-pagar");
    expect(destinos).not.toContain("/ferias/configuracao");
  });
  it("toda configuração listada é reconhecida como rota de Configurações", () => {
    for (const href of GRUPOS_CONFIGURACOES.flatMap((g) => g.links.map((l) => l.href)))
      expect(ROTAS_CONFIGURACAO.test(href), href).toBe(true);
    expect(ROTAS_CONFIGURACAO.test("/financeiro/lancamentos")).toBe(false);
    expect(ROTAS_CONFIGURACAO.test("/avaliacoes/123")).toBe(false);
    expect(ROTAS_CONFIGURACAO.test("/membrosx")).toBe(false);
  });
});
