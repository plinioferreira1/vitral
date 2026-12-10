/** Modalidade do financiamento gravada no processo (`processos.modalidade_financiamento`). */
export type ModalidadeFinanciamento = "sbpe" | "mcmv";

export const MODALIDADES_FINANCIAMENTO: Record<ModalidadeFinanciamento, string> = {
  sbpe: "SBPE",
  mcmv: "Minha Casa Minha Vida (MCMV)",
};

/** Lê o valor vindo do formulário ou do banco; qualquer coisa fora da lista vira "não informada". */
export function modalidadeFinanciamento(valor: unknown): ModalidadeFinanciamento | null {
  return valor === "sbpe" || valor === "mcmv" ? valor : null;
}

export function nomeModalidade(valor: unknown): string | undefined {
  const m = modalidadeFinanciamento(valor);
  return m ? MODALIDADES_FINANCIAMENTO[m] : undefined;
}
