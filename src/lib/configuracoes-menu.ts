/**
 * Fonte única das Configurações: a página /configuracoes mostra estes grupos,
 * a busca procura neles e o menu lateral tem só o link "Configurações".
 * Para incluir um destino novo, acrescente-o aqui (e, se for uma rota nova,
 * em ROTAS_CONFIGURACAO para o menu continuar marcando "Configurações").
 */
export type IconeConfiguracao =
  | "usuarios" | "pessoal" | "regras-pessoal"
  | "etapas" | "checklist" | "rotinas"
  | "categorias" | "email" | "avaliacoes" | "termo"
  | "tutoriais" | "primeiros-passos" | "desenvolvimento";

export type LinkConfiguracao = {
  href: string;
  label: string;
  descricao: string;
  icone: IconeConfiguracao;
  /** Palavras extras para a busca (sinônimos que a equipe costuma usar). */
  termos?: string;
  soDiretor?: boolean;
};
export type GrupoConfiguracao = { titulo: string; descricao: string; links: readonly LinkConfiguracao[] };

export const GRUPOS_CONFIGURACOES: readonly GrupoConfiguracao[] = [
  { titulo: "Equipe", descricao: "Quem usa o Vitral e o departamento pessoal.", links: [
    { href: "/membros", label: "Usuários e acessos", descricao: "Contas, convites, áreas de acesso e vínculo dos corretores.", icone: "usuarios", termos: "permissoes convite login senha corretor" },
    { href: "/dp", label: "Departamento pessoal", descricao: "Colaboradores, ponto, banco de horas, férias e ausências.", icone: "pessoal", termos: "dp rh ponto ferias colaboradores" },
    { href: "/dp/configuracoes", label: "Regras de pessoal", descricao: "Empresas, cargos, departamentos, jornadas e regras de férias.", icone: "regras-pessoal", termos: "jornada tolerancia cargos" },
  ] },
  { titulo: "Processos", descricao: "Como vendas, financiamentos e locação andam no dia a dia.", links: [
    { href: "/etapas-padrao", label: "Etapas dos processos", descricao: "Sequência de etapas de vendas e financiamentos.", icone: "etapas", termos: "modelo fluxo prazos" },
    { href: "/checklists-financiamento", label: "Checklists de financiamento", descricao: "Itens conferidos em cada financiamento.", icone: "checklist", termos: "conformidade documentos" },
    { href: "/tarefas-recorrentes", label: "Rotinas de locação", descricao: "Tarefas e periodicidades da operação de locação.", icone: "rotinas", termos: "recorrentes" },
  ] },
  { titulo: "Financeiro e documentos", descricao: "Categorias, resumos por e-mail e dados dos documentos emitidos.", links: [
    { href: "/financeiro/categorias", label: "Categorias financeiras", descricao: "Categorias de receitas e despesas e centros de resultado.", icone: "categorias", termos: "centro de custo" },
    { href: "/financeiro/configuracoes-email", label: "Resumos por e-mail", descricao: "Quem recebe os resumos diários financeiros e dos processos.", icone: "email", termos: "email destinatarios avisos" },
    { href: "/avaliacoes/configuracao", label: "Avaliações de imóveis", descricao: "Dados e parâmetros das avaliações comerciais.", icone: "avaliacoes", termos: "laudo ptam responsavel tecnica" },
    { href: "/vendas/termos-entrega/configuracao", label: "Termo de entrega de chaves", descricao: "Dados da empresa e modelos do termo.", icone: "termo", termos: "chaves" },
  ] },
  { titulo: "Ajuda e treinamento", descricao: "O que aparece em Onboarding e Ajuda.", links: [
    { href: "/tutoriais", label: "Tutoriais", descricao: "Guias e vídeos da Central de ajuda.", icone: "tutoriais", termos: "videos guias ajuda" },
    { href: "/onboarding-corretor", label: "Primeiros passos", descricao: "Checklist de integração de quem chega na equipe.", icone: "primeiros-passos", termos: "onboarding checklist novos" },
    { href: "/desenvolvimento", label: "Central de desenvolvimento", descricao: "Acompanhamento do desenvolvimento da equipe.", icone: "desenvolvimento", soDiretor: true, termos: "aprendizagem" },
  ] },
];

/** Rotas que pertencem às Configurações (o menu marca "Configurações" nelas). */
export const ROTAS_CONFIGURACAO = /^\/(?:configuracoes|membros|dp|ferias|etapas-padrao|checklists-financiamento|tarefas-recorrentes|financeiro\/categorias|financeiro\/configuracoes-email|avaliacoes\/configuracao|vendas\/termos-entrega\/configuracao|tutoriais|onboarding-corretor|desenvolvimento)(?:\/|$)/;

const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("pt-BR").replace(/[^\p{L}\p{N}\s]/gu, "");

/** Grupos visíveis para a pessoa, filtrados pela busca (todas as palavras, sem acento). */
export function filtrarConfiguracoes(busca: string, { ehDiretor = false }: { ehDiretor?: boolean } = {}) {
  const termos = normalizar(busca.trim()).split(/\s+/).filter(Boolean);
  return GRUPOS_CONFIGURACOES.map((grupo) => ({
    ...grupo,
    links: grupo.links.filter((link) => {
      if (link.soDiretor && !ehDiretor) return false;
      const texto = normalizar(`${grupo.titulo} ${link.label} ${link.descricao} ${link.termos ?? ""}`);
      return termos.every((termo) => texto.includes(termo));
    }),
  })).filter((grupo) => grupo.links.length);
}
