/** Campos monetários na tela exibem pt-BR, mas os formulários enviam decimal canônico. */
export function interpretarMoedaBR(entrada: string): number | null {
  const s = entrada.replace(/R\$\s?/gi, "").replace(/\s/g, "");
  if (!s) return null;
  if (!/^[\d.,]+$/.test(s)) return null;
  const ultimaVirgula = s.lastIndexOf(",");
  const ultimoPonto = s.lastIndexOf(".");
  let numero: string;
  if (ultimaVirgula >= 0 && ultimoPonto >= 0) {
    const separadorDecimal = ultimaVirgula > ultimoPonto ? "," : ".";
    numero = separadorDecimal === ","
      ? s.replace(/\./g, "").replace(",", ".")
      : s.replace(/,/g, "");
  } else if (ultimaVirgula >= 0) {
    numero = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) {
    numero = s.replace(/\./g, "");
  } else {
    numero = s;
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(numero)) return null;
  const valor = Number(numero);
  return Number.isFinite(valor) && valor >= 0 ? valor : null;
}
export function formatarMoedaBR(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
export function decimalParaFormulario(valor: number | null): string {
  return valor === null ? "" : valor.toFixed(2);
}
export function interpretarPercentualBR(entrada: string): number | null {
  if (!entrada.trim()) return null;
  const n = Number(entrada.replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

export type ModalidadeCaixa = "sbpe" | "mcmv" | null;
export type ModoCalculoComissao = "automatico" | "manual";

export function identificarBancoComissao(nome: string | null): "itau" | "caixa" | "outro" {
  const normalizado = (nome ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (normalizado.includes("itau")) return "itau";
  if (normalizado.includes("caixa") || normalizado.includes("cef")) return "caixa";
  return "outro";
}

export function calcularComissaoAutomatica(
  bancoNome: string | null,
  valorFinanciado: number | null,
  modalidadeCaixa: ModalidadeCaixa,
): number | null {
  if (valorFinanciado === null || !Number.isFinite(valorFinanciado) || valorFinanciado < 0) return null;
  const banco = identificarBancoComissao(bancoNome);
  if (banco === "itau") return centavos(valorFinanciado * 0.01);
  if (banco === "caixa") {
    if (!modalidadeCaixa) return null;
    const calculado = centavos(valorFinanciado * 0.008);
    return modalidadeCaixa === "mcmv" ? Math.min(calculado, 2000) : calculado;
  }
  return null;
}

export function centavos(numero: number): number {
  return Math.round((numero + Number.EPSILON) * 100) / 100;
}

export const DESCONTO_NF_PERCENTUAL = 14;

export type RateioEntrada = {
  comissao_banco: number | null;
  jefte_conduziu: boolean;
  jefte_captou: boolean;
  jefte_percentual?: number | null;
  plinio_direto?: boolean;
  indicador_id: string | null;
  plinio_percentual: number;
  indicacao_percentual: number;
};

/** Comissão do banco é bruta; retenção da NF sai antes do rateio de repasses. */
export function calcularRateioFinanciamento(r: RateioEntrada) {
  const bruto = Number(r.comissao_banco ?? 0);
  const descontoNf = centavos(bruto * DESCONTO_NF_PERCENTUAL / 100);
  const liquido = centavos(bruto - descontoNf);
  const conduziu = r.jefte_conduziu;
  const percentualJefte = conduziu ? (r.jefte_percentual ?? (20 + (r.jefte_captou ? 25 : 0))) : 0;
  const percentualPlinio = (conduziu || r.plinio_direto) ? Number(r.plinio_percentual) : 0;
  const percentualIndicador = r.indicador_id ? Number(r.indicacao_percentual) : 0;
  const je = centavos(liquido * percentualJefte / 100);
  const pl = centavos(liquido * percentualPlinio / 100);
  const ind = centavos(liquido * percentualIndicador / 100);
  const percentual = percentualJefte + percentualPlinio + percentualIndicador;
  return {
    bruto, descontoNf, liquido, je, pl, ind,
    sacra: centavos(liquido - je - pl - ind),
    percentual,
  };
}
