import type { LinkContexto } from "@/components/navegacao-contexto";

/**
 * Atalhos de contexto da operação comercial de Vendas (faixa abaixo do
 * título). Um só lugar para as telas de Vendas mostrarem os mesmos destinos,
 * na mesma ordem do menu (fluxo comercial: negociação → processo → certidões). Só inclui telas abertas a todos que têm Vendas; destinos
 * restritos (Fonte de Vendas, Termos de entrega) seguem pelo menu principal.
 */
export const NAVEGACAO_VENDAS: LinkContexto[] = [
  { href: "/vendas/negociacoes", label: "Negociações" },
  { href: "/vendas", label: "Processos de venda" },
  { href: "/certidoes", label: "Certidões" },
];
