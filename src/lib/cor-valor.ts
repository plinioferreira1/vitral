/**
 * Cor de leitura de valores financeiros na tela: crédito/receita em verde,
 * débito/despesa em vermelho, zero neutro. Só aparência — não muda valores.
 */
export const COR_RECEITA = "text-emerald-700";
export const COR_DESPESA = "text-rose-700";
export const COR_NEUTRA = "text-ink";

/** Pela direção do valor (positivo = entrada, negativo = saída). */
export function corPorSinal(centavos: number): string {
  return centavos > 0 ? COR_RECEITA : centavos < 0 ? COR_DESPESA : COR_NEUTRA;
}

/** Pelo tipo do lançamento (o saldo em aberto é sempre positivo). */
export function corPorTipo(tipo: string): string {
  return tipo === "receita" ? COR_RECEITA : tipo === "despesa" ? COR_DESPESA : COR_NEUTRA;
}
