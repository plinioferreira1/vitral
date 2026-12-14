/**
 * Quem pode o quê no módulo de Avaliação. O banco aplica as mesmas
 * regras (funções avaliacao_* e gatilho de transição); isto serve para a
 * tela mostrar só o que a pessoa pode fazer e dar mensagens claras.
 */

import { liberadoParaNivel } from "../em-finalizacao";
import type { Modalidade } from "./tipos";

export type PapelAvaliacao = {
  usuarioId: string;
  nivel: string;
  /** é a avaliadora responsável técnica configurada */
  ehResponsavelTecnica: boolean;
};

const EQUIPE_INTERNA = ["diretor", "gerente", "supervisor", "auxiliar", "gerente_locacao"];

/** Pausa operacional: preserva estudos, versões, configuração e arquivos. */
export const AVALIACOES_ATIVAS = false;
export const MENSAGEM_AVALIACOES_INATIVAS = "Avaliações de Imóveis temporariamente indisponíveis.";

export function podeAcessarModulo(nivel: string, ativo: boolean = AVALIACOES_ATIVAS): boolean {
  return ativo && nivel !== "social_media" && liberadoParaNivel("avaliacoes", nivel);
}

/** Equipe interna vê tudo; corretor só o que criou. */
export function podeVerAvaliacao(papel: PapelAvaliacao, criadoPor: string): boolean {
  return EQUIPE_INTERNA.includes(papel.nivel) || papel.usuarioId === criadoPor;
}

/**
 * PTAM: só a responsável técnica aprova e emite.
 * Estudo comercial: qualquer pessoa da equipe com acesso ao módulo; o
 * documento sai sempre assinado pela responsável técnica configurada.
 */
export function podeAprovar(papel: PapelAvaliacao, modalidade: Modalidade): boolean {
  if (papel.ehResponsavelTecnica) return true;
  return modalidade === "estudo_comercial" && papel.nivel !== "social_media";
}

export function podeConfigurar(papel: PapelAvaliacao): boolean {
  return papel.ehResponsavelTecnica || papel.nivel === "diretor" || papel.nivel === "gerente";
}
