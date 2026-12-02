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
export type RateioEntrada = {
  comissao_banco: number | null;
  jefte_conduziu: boolean;
  jefte_captou: boolean;
  indicador_id: string | null;
  plinio_percentual: number;
  indicacao_percentual: number;
};
/** Mesma regra de rateio que o servidor grava: Plínio só participa quando Jefté conduz. */
export function calcularRateioFinanciamento(r: RateioEntrada) {
  const banco = Number(r.comissao_banco ?? 0);
  const conduziu = r.jefte_conduziu;
  const je = Math.round(banco * ((conduziu ? 20 : 0) + (conduziu && r.jefte_captou ? 25 : 0))) / 100;
  const pl = Math.round(banco * (conduziu ? Number(r.plinio_percentual) : 0)) / 100;
  const ind = Math.round(banco * (r.indicador_id ? Number(r.indicacao_percentual) : 0)) / 100;
  const arred = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const percentual = (conduziu ? 20 : 0) + (conduziu && r.jefte_captou ? 25 : 0)
    + (conduziu ? Number(r.plinio_percentual) : 0)
    + (r.indicador_id ? Number(r.indicacao_percentual) : 0);
  return { je: arred(je), pl: arred(pl), ind: arred(ind), sacra: arred(banco - arred(je) - arred(pl) - arred(ind)), percentual };
}
