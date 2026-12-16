import { ROTAS_CONFIGURACAO } from "./configuracoes-menu";
import { EM_FINALIZACAO } from "./em-finalizacao";
import type { PermissoesUsuario } from "./permissoes";

export type LinkMenu = { href: string; label: string };
export type SubItemMenu = LinkMenu | { label: string; children: LinkMenu[] };
export type ItemMenu = LinkMenu | { label: string; children: SubItemMenu[] };

export function montarMenu(p: PermissoesUsuario): ItemMenu[] {
  const operacional = !p.ehCorretor && !p.ehSocialMedia;
  // telas em finalização só aparecem para a gestão (diretor/gerente)
  // Controle de Débitos já liberado também ao supervisor (nível operacional sem acesso total)
  const ehSupervisor = operacional && !p.nivelComAcessoTotal;
  const verDebitos = !EM_FINALIZACAO.debitos || p.podeConfigurar || ehSupervisor;
  const verTermosEntrega = !EM_FINALIZACAO.termosEntrega || p.podeConfigurar;
  const documentos: ItemMenu = {
    label: "Documentos",
    children: [
      { href: "/autorizacoes", label: "Autorizações de venda" },
      { href: "/propostas", label: "Propostas de compra" },
      { href: "/termos-visita", label: "Termos de visita" },
    ],
  };
  const ferramentas: ItemMenu = {
    label: "Ferramentas",
    children: [
      { href: "/calculadora", label: "Cálculo proporcional" },
      ...(operacional && p.temLocacao ? [
        { href: "/locacao/multa-juros", label: "Multa e juros da locação" },
      ] : []),
      { href: "/calculadora-data", label: "Cálculo de datas" },
      { href: "/cartorio", label: "Simulação de custas" },
      ...(operacional && p.podeConfigurar ? [{ href: "/relatorio-semanal", label: "Resumo semanal" }] : []),
    ],
  };
  const itens: ItemMenu[] = [{ href: "/", label: "Início" }, { href: "/demandas", label: "Demandas" }];
  if (p.ehCorretor || p.temPapelCorretor) itens.push({ href: "/minhas-vendas", label: "Minhas vendas" });
  if (operacional && p.temFinanciamento) itens.push({ href: "/meus-financiamentos", label: "Meus financiamentos" });
  if (operacional) {
    itens.push({ href: "/calendario", label: "Calendário" });
    if (p.podeConfigurar) itens.push({ href: "/painel-sacra", label: "Resultados" });
    if (p.temVenda) itens.push({
      label: "Vendas",
      children: [
        // Ordem do fluxo comercial: negociação → processo → entrega.
        { href: "/vendas?aba=resumo", label: "Visão geral" },
        { href: "/vendas/negociacoes", label: "Negociações" },
        { href: "/vendas?aba=andamento", label: "Processos de venda" },
        ...(verTermosEntrega ? [{ href: "/vendas/termos-entrega", label: "Entrega de chaves" }] : []),
        ...(p.podeConfigurar ? [{ href: "/vendas/fontes-leads", label: "Fonte de Vendas" }] : []),
      ],
    });
    if (p.temFinanciamento) itens.push({
      label: "Financiamentos",
      children: [
        { href: "/financiamentos?aba=resumo", label: "Visão geral" },
        { href: "/financiamentos?aba=andamento", label: "Processos de financiamento" },
        { href: "/financiamentos?aba=processos", label: "Checklists de documentos" },
        { href: "/financiamentos?aba=custas", label: "Simulação de custas" },
      ],
    });
    if (p.temLocacao) itens.push({
      label: "Locação",
      children: [
        { href: "/locacao?aba=resumo", label: "Visão geral" },
        { href: "/locacao?aba=contratos", label: "Carteira" },
        {
          label: "Novas locações",
          children: [
            { href: "/locacao?aba=entrada", label: "Acompanhamento" },
            { href: "/locacao/anuncios", label: "Anúncios" },
            { href: "/locacao/ficha-cadastral", label: "Fichas cadastrais" },
          ],
        },
        {
          label: "Gestão de contratos",
          children: [
            { href: "/locacao?aba=agenda", label: "Reajustes e renovações" },
            ...(verDebitos ? [{ href: "/locacao/debitos", label: "Débitos e encargos" }] : []),
            { href: "/locacao/caucoes", label: "Garantias e cauções" },
            { href: "/locacao?aba=rescisao", label: "Rescisões" },
            { href: "/locacao/operacao", label: "Operação de locação" },
          ],
        },
        {
          label: "Documentos e ferramentas",
          children: [
            { href: "/locacao?aba=recursos", label: "Central de recursos" },
            { href: "/locacao/documentos", label: "Documentos" },
            ...(p.nivelComAcessoTotal ? [{ href: "/locacao/contratos", label: "Gerar contratos" }] : []),
            ...(p.podeConfigurar ? [
              { href: "/locacao/emails", label: "E-mails da Locação" },
              { href: "/locacao/comunicados", label: "Comunicados" },
            ] : []),
          ],
        },
      ],
    });
  }
  if (!p.ehSocialMedia) itens.push(documentos);
  if (operacional && p.podeConfigurar) itens.push({
    label: "Financeiro",
    children: [
      { href: "/financeiro", label: "Visão geral" },
      { href: "/financeiro/lancamentos", label: "Lançamentos" },
      { href: "/financeiro/extratos", label: "Conciliação bancária" },
      {
        label: "Comissões",
        children: [
          { href: "/financeiro/comissoes-vendas", label: "Vendas" },
          { href: "/financeiro/comissoes-financiamento", label: "Financiamento" },
        ],
      },
      { href: "/financeiro/contas-e-cartoes", label: "Contas e cartões" },
      { href: "/financeiro/relatorios", label: "Relatórios" },
    ],
  });
  itens.push(ferramentas);
  itens.push({ href: "/corretor", label: "Onboarding e Ajuda" });
  // Configurações: um único link; tudo fica organizado na página /configuracoes
  // (GRUPOS_CONFIGURACOES), inclusive Departamento pessoal e Central de desenvolvimento.
  if (operacional && p.podeConfigurar) itens.push({ href: "/configuracoes", label: "Configurações" });
  return itens;
}

/** Escolhe o destino mais específico para não marcar dois grupos ao mesmo tempo. */
export function hrefAtivoMenu(itens: ItemMenu[], pathname: string, query: URLSearchParams): string | undefined {
  const parametros = new URLSearchParams(query);
  // Rotas internas permanecem acessíveis, mas destacam o grupo enxuto correspondente.
  const aliases: Array<[RegExp, string]> = [
    [/^\/locacao\/ficha-proprietario(?:\/|$)/, "/locacao/ficha-cadastral"],
    [/^\/locacao\/novo(?:\/|$)/, "/locacao?aba=entrada"],
    [/^\/locacao\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?:\/|$)/i, "/locacao?aba=contratos"],
    [/^\/financeiro\/(?:contas-a-pagar|contas-a-receber)(?:\/|$)/, "/financeiro/lancamentos"],
    [/^\/financeiro\/(?:transferencias|cartao-corporativo|contas-bancarias|pessoas|documentos-pdf)(?:\/|$)/, "/financeiro/contas-e-cartoes"],
    [ROTAS_CONFIGURACAO, "/configuracoes"],
  ];
  const urls = itens.flatMap(item => "href" in item ? [item.href] : item.children.flatMap(filho => "href" in filho ? [filho.href] : filho.children.map(neto => neto.href)));
  for (const [regex, destino] of aliases) {
    if (regex.test(pathname) && urls.includes(destino)) return destino;
  }
  if (pathname === "/locacao") {
    const aba = parametros.get("aba");
    if (aba === "multa" && urls.includes("/locacao?aba=recursos")) return "/locacao?aba=recursos";
    if (aba === "inadimplencias" && urls.includes("/locacao/debitos")) return "/locacao/debitos";
    if (aba === "inadimplencias" && urls.includes("/locacao?aba=contratos")) return "/locacao?aba=contratos";
  }
  if (["/vendas", "/financiamentos", "/locacao"].includes(pathname) && !parametros.has("aba")) {
    parametros.set("aba", "resumo");
  }
  const links = itens.flatMap((item) =>
    "href" in item ? [item] : item.children.flatMap((filho) => "href" in filho ? [filho] : filho.children)
  );
  return links
    .filter(({ href }) => {
      const [caminho, params] = href.split("?");
      if (caminho === "/") return pathname === "/";
      if (pathname !== caminho && !pathname.startsWith(caminho + "/")) return false;
      return [...new URLSearchParams(params).entries()].every(([chave, valor]) => parametros.get(chave) === valor);
    })
    .sort((a, b) => b.href.split("?")[0].length - a.href.split("?")[0].length || b.href.length - a.href.length)[0]?.href;
}
