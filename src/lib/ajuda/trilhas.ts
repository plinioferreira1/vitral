import type { PermissoesUsuario } from "@/lib/permissoes";

export type LinkTrilha = { titulo: string; href: string; descricao: string };
export type Trilha = { nome: string; links: LinkTrilha[] };

/**
 * "Sua trilha" no Onboarding e Ajuda: atalhos para as telas que a pessoa
 * realmente pode abrir, conforme as permissões atuais (as mesmas usadas pelo
 * menu). Não concede acesso a nada — só escolhe links. Função pura.
 */
export function montarTrilha(nivel: string, p: PermissoesUsuario): Trilha {
  if (p.ehSocialMedia)
    return {
      nome: "Comunicação",
      links: [
        { titulo: "Guias e modelos", href: "#biblioteca", descricao: "Mensagens e conteúdos da equipe" },
        { titulo: "Minhas demandas", href: "/demandas", descricao: "Acompanhe tarefas atribuídas" },
      ],
    };
  if (p.ehCorretor)
    return {
      nome: "Corretagem",
      links: [
        { titulo: "Captação e vendas", href: "/corretor?assunto=Captação#biblioteca", descricao: "Guias de captação, abordagem e documentação" },
        { titulo: "Minhas vendas", href: "/minhas-vendas", descricao: "Acompanhe seus negócios" },
        { titulo: "Termos de visita", href: "/termos-visita", descricao: "Documentos para visitas" },
        { titulo: "Propostas de compra", href: "/propostas", descricao: "Carta proposta com assinatura digital" },
      ],
    };
  const links: LinkTrilha[] = [];
  if (p.temVenda) {
    links.push(
      { titulo: "Negociações", href: "/vendas/negociacoes", descricao: "Propostas em andamento e próximos contatos" },
      { titulo: "Processos de venda", href: "/vendas?aba=andamento", descricao: "Etapas, prazos e documentos das vendas" },
    );
  }
  if (p.temFinanciamento)
    links.push({ titulo: "Financiamentos", href: "/financiamentos?aba=andamento", descricao: "Processos e documentos necessários" });
  if (p.temLocacao)
    links.push({ titulo: "Contratos de locação", href: "/locacao?aba=contratos", descricao: "Carteira e documentação" });
  if (p.temPapelCorretor) links.push({ titulo: "Minhas vendas", href: "/minhas-vendas", descricao: "Seus negócios como corretor" });
  links.push(
    { titulo: "Central de Demandas", href: "/demandas", descricao: "Atividades, prazos e prioridades" },
    { titulo: "Calendário", href: "/calendario", descricao: "Compromissos e prazos" },
  );
  const nome =
    p.temVenda && !p.temLocacao && !p.temFinanciamento
      ? "Vendas"
      : p.temLocacao && !p.temVenda && !p.temFinanciamento
        ? "Locação"
        : nivel === "diretor" || nivel === "gerente"
          ? "Gestão"
          : "Operação";
  return { nome, links: links.slice(0, 5) };
}
