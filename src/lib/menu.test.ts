import { describe, expect, it } from "vitest";
import { hrefAtivoMenu, montarMenu, type ItemMenu } from "./menu";
import type { PermissoesUsuario } from "./permissoes";

const gestor: PermissoesUsuario = {
  ehCorretor: false, ehSocialMedia: false, nivelComAcessoTotal: true,
  podeConfigurar: true, temVenda: true, temFinanciamento: true, temLocacao: true,
};
function destinos(itens: ItemMenu[]): string[] {
  return itens.flatMap((item) => "href" in item ? [item.href] :
    item.children.flatMap((filho) => "href" in filho ? [filho.href] : filho.children.map((neto) => neto.href)));
}
describe("navegação por acesso", () => {
  it("restringe a Central de Desenvolvimento aos diretores e oferece aprendizagem a todos", () => {
    // A Central de Desenvolvimento fica na página de Configurações, só para diretores
    // (ver configuracoes-menu.test.ts); o menu lateral não a lista.
    expect(destinos(montarMenu({ ...gestor, ehDiretor: true }))).not.toContain("/desenvolvimento");
    expect(destinos(montarMenu({ ...gestor, ehCorretor: true }))).toContain("/corretor");
    expect(destinos(montarMenu(gestor))).not.toContain("/aprendizagem");
  });
  it("posiciona Resultados imediatamente depois de Calendário, sem duplicar", () => {
    const menu = montarMenu(gestor);
    const indice = menu.findIndex(item => "href" in item && item.href === "/calendario");
    expect(menu[indice + 1]).toEqual({ href: "/painel-sacra", label: "Resultados" });
    expect(menu.some(item => item.label === "Relatórios")).toBe(false);
    expect(destinos([menu.find(item => item.label === "Ferramentas")!])).toContain("/relatorio-semanal");
    expect(destinos(menu).filter(href => href === "/painel-sacra")).toHaveLength(1);
    expect(destinos(menu).filter(href => href === "/relatorio-semanal")).toHaveLength(1);
  });
  it("mantém financeiro, relatórios e administração fora do menu do auxiliar", () => {
    const itens = montarMenu({ ...gestor, podeConfigurar: false });
    expect(itens.map((i) => i.label)).not.toContain("Configurações");
    expect(destinos(itens).some((href) => href.startsWith("/financeiro"))).toBe(false);
    expect(destinos(itens)).not.toContain("/relatorio-semanal");
    expect(destinos(itens)).not.toContain("/painel-sacra");
    expect(destinos(itens)).not.toContain("/locacao?aba=multa");
  });
  it("acumula corretagem com cargo administrativo sem remover os módulos de gestão", () => {
    const menu = montarMenu({ ...gestor, temPapelCorretor: true });
    const hrefs = destinos(menu);
    expect(hrefs).toContain("/minhas-vendas");
    expect(hrefs).toContain("/financeiro");
    expect(hrefs).toContain("/vendas?aba=andamento");
    expect(hrefs).toContain("/financiamentos?aba=andamento");
    expect(hrefs).toContain("/configuracoes");
  });
  it("não oferece calendário operacional ou multa ao corretor", () => {
    const hrefs = destinos(montarMenu({ ...gestor, ehCorretor: true }));
    expect(hrefs).not.toContain("/avaliacoes");
    expect(hrefs).toContain("/minhas-vendas");
    expect(hrefs).not.toContain("/painel-sacra");
    expect(hrefs.some((h) => h.startsWith("/vendas"))).toBe(false);
    expect(hrefs).not.toContain("/calendario");
    expect(hrefs).not.toContain("/locacao?aba=multa");
    expect(hrefs.some((h) => h.startsWith("/financeiro"))).toBe(false);
  });
  it("não oferece documentos ou administração ao social media", () => {
    expect(montarMenu({ ...gestor, ehSocialMedia: true }).map((i) => i.label))
      .toEqual(["Início", "Demandas", "Ferramentas", "Onboarding e Ajuda"]);
  });
  it("respeita categorias e não oferece multa sem acesso à locação", () => {
    const hrefs = destinos(montarMenu({ ...gestor, podeConfigurar: false, temVenda: false, temLocacao: false }));
    expect(hrefs.some((h) => h.startsWith("/vendas") || h.startsWith("/locacao"))).toBe(false);
    expect(hrefs).toContain("/financiamentos?aba=andamento");
    expect(hrefs).toContain("/meus-financiamentos");
    expect(destinos(montarMenu({ ...gestor, podeConfigurar: false, temFinanciamento: false }))).not.toContain("/meus-financiamentos");
    expect(destinos(montarMenu({ ...gestor, ehCorretor: true }))).not.toContain("/meus-financiamentos");
  });
  it("nomeia atalhos de Vendas e Financiamentos de forma clara sem duplicar rotas", () => {
    const menu = montarMenu(gestor);
    const vendas = menu.find(item => item.label === "Vendas");
    const financiamentos = menu.find(item => item.label === "Financiamentos");
    expect(vendas && "children" in vendas ? vendas.children : []).toEqual(expect.arrayContaining([
      { href: "/vendas?aba=andamento", label: "Processos de venda" },
      { href: "/vendas/termos-entrega", label: "Entrega de chaves" },
    ]));
    expect(financiamentos && "children" in financiamentos ? financiamentos.children : []).toEqual(expect.arrayContaining([
      { href: "/financiamentos?aba=andamento", label: "Processos de financiamento" },
      { href: "/financiamentos?aba=processos", label: "Checklists de documentos" },
      { href: "/financiamentos?aba=custas", label: "Simulação de custas" },
    ]));
    expect(destinos(menu).filter(href => href === "/painel-sacra")).toHaveLength(1);
    expect(destinos(menu).filter(href => href === "/relatorio-semanal")).toHaveLength(1);
  });
  it("cada destino tem uma única entrada principal", () => {
    const hrefs = destinos(montarMenu(gestor));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toContain("/painel-sacra");
    expect(hrefs).not.toContain("/financeiro/agenda");
    // a calculadora de custas do financiamento é diferente da simulação de cartório
    expect(hrefs).toContain("/financiamentos?aba=custas");
    expect(hrefs).toContain("/cartorio");
  });
  it("agrupa acessos secundários de Locação preservando permissões", () => {
    const menu = montarMenu(gestor);
    const locacao = menu.find(item => item.label === "Locação");
    expect(locacao && "children" in locacao).toBe(true);
    if (!locacao || !("children" in locacao)) return;
    expect(locacao.children.map(item => item.label)).toEqual([
      "Visão geral", "Carteira", "Novas locações", "Gestão de contratos", "Documentos e ferramentas",
    ]);
    const grupo = (label: string) => {
      const item = locacao.children.find(item => item.label === label);
      return item && "children" in item ? item.children.map(item => item.href) : [];
    };
    expect(grupo("Novas locações")).toEqual(["/locacao?aba=entrada", "/locacao/anuncios", "/locacao/ficha-cadastral"]);
    expect(grupo("Gestão de contratos")).toEqual(["/locacao?aba=agenda", "/locacao/debitos", "/locacao/caucoes", "/locacao?aba=rescisao", "/locacao/operacao"]);
    expect(grupo("Documentos e ferramentas")).toEqual(["/locacao?aba=recursos", "/locacao/documentos", "/locacao/emails", "/locacao/comunicados"]);
    const semGestao = montarMenu({ ...gestor, podeConfigurar: false, nivelComAcessoTotal: false });
    const destinosRestritos = destinos(semGestao);
    expect(destinosRestritos).not.toContain("/locacao/emails");
    expect(destinosRestritos).not.toContain("/locacao/contratos");
    expect(destinos(menu)).not.toContain("/locacao/contratos");
    expect(destinosRestritos).toContain("/locacao/ficha-cadastral");
  });
  it("Configurações é um único link, sem submenu, só para quem configura", () => {
    const menu = montarMenu(gestor);
    const configuracoes = menu.find((i) => i.label === "Configurações")!;
    expect(configuracoes).toEqual({ href: "/configuracoes", label: "Configurações" });
    const hrefs = destinos(menu);
    for (const interno of ["/dp", "/dp/configuracoes", "/membros", "/etapas-padrao", "/tutoriais"])
      expect(hrefs).not.toContain(interno);
    expect(menu.some(i => i.label === "Departamento pessoal")).toBe(false);
    expect(destinos(montarMenu({ ...gestor, podeConfigurar: false }))).not.toContain("/configuracoes");
  });
});
describe("destino ativo", () => {
  const menu = montarMenu(gestor);
  it.each([
    ["/vendas", "", "/vendas?aba=resumo"],
    ["/vendas/negociacoes/123", "", "/vendas/negociacoes"],
    ["/financiamentos", "", "/financiamentos?aba=resumo"],
    ["/locacao", "", "/locacao?aba=resumo"],
    ["/financiamentos", "aba=custas", "/financiamentos?aba=custas"],
    ["/dp", "", "/configuracoes"],
    ["/dp/colaboradores/123", "aba=ponto", "/configuracoes"],
    ["/ferias/equipe", "aba=calendario", "/configuracoes"],
    ["/dp/ponto", "colaborador=1", "/configuracoes"],
    ["/membros", "", "/configuracoes"],
    ["/financeiro/categorias", "", "/configuracoes"],
    ["/financeiro/relatorios", "", "/financeiro/relatorios"],
    ["/financeiro/configuracoes-email", "", "/configuracoes"],
    ["/locacao/ficha-cadastral/123", "", "/locacao/ficha-cadastral"],
    ["/locacao/ficha-proprietario/123", "", "/locacao/ficha-cadastral"],
    ["/locacao", "aba=contratos", "/locacao?aba=contratos"],
    ["/locacao", "aba=rescisao", "/locacao?aba=rescisao"],
    ["/locacao", "aba=agenda", "/locacao?aba=agenda"],
    ["/locacao", "aba=entrada", "/locacao?aba=entrada"],
    ["/locacao", "aba=recursos", "/locacao?aba=recursos"],
    ["/locacao", "aba=multa", "/locacao?aba=recursos"],
    ["/locacao", "aba=inadimplencias", "/locacao/debitos"],
    ["/locacao/novo", "", "/locacao?aba=entrada"],
    ["/locacao/12345678-abcd-1234-abcd-123456789abc", "", "/locacao?aba=contratos"],
    ["/locacao/caucoes/12345678-abcd-1234-abcd-123456789abc", "", "/locacao/caucoes"],
    ["/locacao/anuncios", "", "/locacao/anuncios"],
    ["/locacao/operacao", "aba=seguro", "/locacao/operacao"],
    ["/financeiro/pessoas/123/editar", "", "/financeiro/contas-e-cartoes"],
    ["/financeiro/contas-a-receber", "", "/financeiro/lancamentos"],
    ["/financeiro/extratos", "", "/financeiro/extratos"],
    ["/financeiro/comissoes-vendas", "", "/financeiro/comissoes-vendas"],
    ["/financeiro/transferencias", "", "/financeiro/contas-e-cartoes"],
  ])("marca apenas o destino específico em %s?%s", (pathname, query, esperado) => {
    expect(hrefAtivoMenu(menu, pathname, new URLSearchParams(query))).toBe(esperado);
  });
  it("não confunde prefixos semelhantes", () => {
    expect(hrefAtivoMenu(menu, "/avaliacoes-outra", new URLSearchParams())).toBeUndefined();
  });
});

describe("avaliações em ferramentas", () => {
  it("oculta seleção e avaliações de todos os menus", () => {
    const itens = montarMenu(gestor);
    const ferramentas = itens.find((i) => i.label === "Ferramentas")!;
    expect(destinos([ferramentas])).not.toContain("/avaliacoes");
    expect(destinos(itens)).not.toContain("/avaliacao-imovel");
    expect(destinos([itens.find((i) => i.label === "Documentos")!])).not.toContain("/avaliacoes");
    expect(destinos(itens)).not.toContain("/selecao-imoveis");
    expect(destinos(itens)).not.toContain("/avaliacoes/configuracao");
    expect(destinos(montarMenu({ ...gestor, ehSocialMedia: true }))).not.toContain("/avaliacoes");
  });
});

describe("ordem do grupo Vendas", () => {
  it("segue o fluxo comercial: negociações antes de processos", async () => {
    const { montarMenu } = await import("./menu");
    const vendas = montarMenu({ ehCorretor: false, ehSocialMedia: false, nivelComAcessoTotal: true, podeConfigurar: true, temVenda: true, temFinanciamento: false, temLocacao: false })
      .find((i) => i.label === "Vendas");
    const hrefs = vendas && "children" in vendas ? vendas.children.flatMap((c) => ("href" in c ? [c.href] : [])) : [];
    expect(hrefs.indexOf("/vendas/negociacoes")).toBeLessThan(hrefs.indexOf("/vendas?aba=andamento"));
    expect(hrefs).not.toContain("/certidoes");
  });
});
