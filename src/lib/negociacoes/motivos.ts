/**
 * Motivos de perda (desistência) de uma negociação: escolhidos numa lista
 * fixa para dar para comparar no resumo do mês. O detalhe é opcional, a não
 * ser em "Outro". Gravado em `motivo_perda` como "Motivo — detalhe";
 * registros antigos (texto livre) continuam aparecendo como foram escritos.
 */
export const MOTIVOS_PERDA = [
  "Comprador desistiu",
  "Vendedor desistiu da venda",
  "Valor sem acordo entre as partes",
  "Financiamento não aprovado",
  "Comprador sem condições financeiras",
  "Comprou outro imóvel",
  "Imóvel vendido para outro comprador",
  "Problema na documentação do imóvel",
  "Cliente sem retorno",
  "Outro",
] as const;

export type MotivoPerda = (typeof MOTIVOS_PERDA)[number];

const SEPARADOR = " — ";
export const LIMITE_DETALHE_MOTIVO = 500;

/** Monta o texto gravado ou devolve o erro para mostrar. */
export function montarMotivoPerda(motivo: string, detalhe: string): { ok: true; texto: string } | { ok: false; erro: string } {
  const m = MOTIVOS_PERDA.find((x) => x === motivo.trim());
  if (!m) return { ok: false, erro: "Escolha o motivo da perda na lista." };
  const d = detalhe.replace(/\s+/g, " ").trim();
  if (d.length > LIMITE_DETALHE_MOTIVO) return { ok: false, erro: `O detalhe pode ter até ${LIMITE_DETALHE_MOTIVO} caracteres.` };
  if (m === "Outro" && !d) return { ok: false, erro: "Em “Outro”, escreva qual foi o motivo." };
  return { ok: true, texto: d ? `${m}${SEPARADOR}${d}` : m };
}

/** Motivo para agrupar no resumo: a categoria da lista, ou o texto antigo como foi escrito. */
export function categoriaMotivo(texto: string | null | undefined): string {
  const t = (texto ?? "").trim();
  if (!t) return "Não informado";
  const categoria = MOTIVOS_PERDA.find((m) => t === m || t.startsWith(`${m}${SEPARADOR}`));
  return categoria ?? t;
}
