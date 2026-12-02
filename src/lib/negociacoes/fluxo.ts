/**
 * Fluxo de pagamento da negociação (coluna `vendas_negociacoes.fluxo_pagamento`,
 * migration 20261202120000). Só registro e consulta: nada aqui altera VGV,
 * comissão ou critério de conversão. Valores sempre em centavos inteiros.
 */

export const TIPOS_PAGAMENTO = [
  { tipo: "sinal", rotulo: "Sinal / arras" },
  { tipo: "entrada", rotulo: "Entrada (recursos próprios)" },
  { tipo: "financiamento", rotulo: "Financiamento bancário" },
  { tipo: "fgts", rotulo: "FGTS" },
  { tipo: "consorcio", rotulo: "Consórcio" },
  { tipo: "intermediaria", rotulo: "Intermediária" },
  { tipo: "parcelas", rotulo: "Parcelas diretas ao vendedor" },
  { tipo: "permuta", rotulo: "Permuta" },
  { tipo: "outro", rotulo: "Outro" },
] as const;

export type TipoPagamento = (typeof TIPOS_PAGAMENTO)[number]["tipo"];
export type ItemFluxo = {
  tipo: TipoPagamento;
  valor_centavos: number;
  data: string | null;
  banco: string;
  observacao: string;
};

export const MAX_ITENS_FLUXO = 30;
const TIPOS = new Set<string>(TIPOS_PAGAMENTO.map((t) => t.tipo));
export const rotuloPagamento = (tipo: string) =>
  TIPOS_PAGAMENTO.find((t) => t.tipo === tipo)?.rotulo ?? "Outro";
/** Tipos em que faz sentido informar o banco/administradora. */
export const usaBanco = (tipo: string) => tipo === "financiamento" || tipo === "consorcio";

const dataValida = (d: unknown): d is string =>
  typeof d === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  !Number.isNaN(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Lê o que veio do banco com tolerância (itens estranhos são descartados). */
export function lerFluxo(valor: unknown): ItemFluxo[] {
  if (!Array.isArray(valor)) return [];
  return valor.flatMap((bruto): ItemFluxo[] => {
    if (!bruto || typeof bruto !== "object") return [];
    const i = bruto as Record<string, unknown>;
    const valorCentavos = Number(i.valor_centavos);
    if (!TIPOS.has(String(i.tipo)) || !Number.isInteger(valorCentavos) || valorCentavos < 0) return [];
    return [{
      tipo: i.tipo as TipoPagamento,
      valor_centavos: valorCentavos,
      data: dataValida(i.data) ? i.data : null,
      banco: usaBanco(String(i.tipo)) ? texto(i.banco, 60) : "",
      observacao: texto(i.observacao, 200),
    }];
  });
}

/**
 * Valida o fluxo enviado pelo formulário (JSON no campo oculto). Devolve o
 * fluxo limpo (itens com valor zero e sem observação são descartados) ou a
 * mensagem de erro para mostrar à pessoa.
 */
export function validarFluxo(json: string): { fluxo: ItemFluxo[] } | { erro: string } {
  if (!json.trim()) return { fluxo: [] };
  let bruto: unknown;
  try {
    bruto = JSON.parse(json);
  } catch {
    return { erro: "Não foi possível ler o fluxo de pagamento. Atualize a página e tente de novo." };
  }
  if (!Array.isArray(bruto)) return { erro: "Fluxo de pagamento inválido." };
  const fluxo: ItemFluxo[] = [];
  for (const [n, item] of bruto.entries()) {
    const i = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const linha = `Linha ${n + 1} do fluxo de pagamento`;
    if (!TIPOS.has(String(i.tipo))) return { erro: `${linha}: escolha a forma de pagamento.` };
    const valor = Number(i.valor_centavos);
    if (!Number.isInteger(valor) || valor < 0 || valor > 99_999_999_999_999)
      return { erro: `${linha}: valor inválido.` };
    if (i.data && !dataValida(i.data)) return { erro: `${linha}: data inválida.` };
    const observacao = texto(i.observacao, 200);
    if (!valor && !observacao) continue; // linha deixada em branco
    fluxo.push({
      tipo: i.tipo as TipoPagamento,
      valor_centavos: valor,
      data: dataValida(i.data) ? i.data : null,
      banco: usaBanco(String(i.tipo)) ? texto(i.banco, 60) : "",
      observacao,
    });
  }
  if (fluxo.length > MAX_ITENS_FLUXO) return { erro: `Use no máximo ${MAX_ITENS_FLUXO} linhas no fluxo de pagamento.` };
  return { fluxo };
}

/** Soma do fluxo e a diferença em relação ao valor da proposta. */
export function resumoFluxo(fluxo: ItemFluxo[], valorPropostaCentavos: number) {
  const total = fluxo.reduce((s, i) => s + i.valor_centavos, 0);
  return {
    total,
    diferenca: valorPropostaCentavos - total, // > 0 falta; < 0 passa do valor
    fecha: fluxo.length > 0 && total === valorPropostaCentavos,
  };
}

export type FiltroPagamento = "todos" | "sem_fluxo" | TipoPagamento;
export function filtroPagamento(valor: unknown): FiltroPagamento {
  return valor === "sem_fluxo" || (typeof valor === "string" && TIPOS.has(valor))
    ? (valor as FiltroPagamento)
    : "todos";
}
/** Negociações cujo fluxo usa a forma escolhida (ou que ainda não têm fluxo). */
export function filtrarPorPagamento<T extends { fluxo_pagamento?: unknown }>(lista: T[], filtro: FiltroPagamento): T[] {
  if (filtro === "todos") return lista;
  return lista.filter((n) => {
    const fluxo = lerFluxo(n.fluxo_pagamento);
    return filtro === "sem_fluxo" ? fluxo.length === 0 : fluxo.some((i) => i.tipo === filtro);
  });
}

/** Formas usadas, sem repetir, na ordem da lista de tipos (para etiquetas). */
export function formasUsadas(fluxo: ItemFluxo[]): string[] {
  const usados = new Set(fluxo.map((i) => i.tipo));
  return TIPOS_PAGAMENTO.filter((t) => usados.has(t.tipo)).map((t) =>
    t.tipo === "entrada" ? "Entrada" : t.tipo === "financiamento" ? "Financiamento" : t.tipo === "parcelas" ? "Parcelas" : t.rotulo,
  );
}

/** Uma linha de texto para o histórico: "Entrada R$ 100.000,00 + Financiamento R$ 400.000,00". */
export function descreverFluxo(fluxo: ItemFluxo[]): string {
  if (!fluxo.length) return "—";
  const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return fluxo.map((i) => `${rotuloPagamento(i.tipo)} ${brl(i.valor_centavos)}`).join(" + ");
}
