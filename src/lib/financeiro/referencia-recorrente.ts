/** Referências de despesas recorrentes: competência, não data de pagamento. */
import { somarMeses } from "../recorrencia";

export type RegraReferencia = "mes_atual" | "mes_anterior" | null;

/** Só aplica regras comprovadas; os demais tipos não são alterados por inferência. */
export function regraReferenciaDespesa(descricao: string, categoria = ""): RegraReferencia {
  const titulo = descricao.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const grupo = categoria.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (/^salari(?:o|os)(?:\b|\s|-)/.test(titulo) || /salarios? e ordenados/.test(grupo)) return "mes_anterior";
  if (/^vale[ -]?(?:alimentacao|transporte)(?:\b|\s|-)/.test(titulo) ||
      /vale[ -]?(?:alimentacao|transporte)/.test(grupo)) return "mes_atual";
  return null;
}

export function descricaoComReferencia(descricao: string, competenciaBase: string, regra: RegraReferencia): string {
  if (!regra) return descricao;
  const mes = somarMeses(competenciaBase.slice(0, 7) + "-01", regra === "mes_anterior" ? -1 : 0).slice(0, 7);
  const [ano, numero] = mes.split("-");
  const ref = numero + "/" + ano;
  const padraoFinal = /(?:\s*[-–—]\s*)?(?:ref(?:er[eê]ncia)?\.?\s*)?\d{2}\/\d{4}\s*$/i;
  if (padraoFinal.test(descricao)) {
    const base = descricao.replace(padraoFinal, "").trimEnd();
    return base.toLowerCase() === "referência" || base.toLowerCase() === "referencia"
      ? base + " - " + ref
      : base + " - Ref. " + ref;
  }
  return descricao.trim() + " - Ref. " + ref;
}

export function competenciaComReferencia(competenciaBase: string, regra: RegraReferencia): string {
  if (!regra) return competenciaBase;
  return somarMeses(competenciaBase.slice(0, 7) + "-01", regra === "mes_anterior" ? -1 : 0);
}
