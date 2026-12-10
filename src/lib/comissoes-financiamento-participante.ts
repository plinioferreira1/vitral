/**
 * Parte de cada participante nas comissões de financiamento (função pura).
 * Usada em "Meus financiamentos": cada pessoa vê só a própria parte, nunca o
 * valor bruto do banco nem a parte dos outros.
 */
import { calcularRateioFinanciamento, type RateioEntrada } from "./comissoes-financiamento-calculo";

/** Contas que recebem as partes fixas do rateio (colunas jefte_* e plinio_*). */
export const PARTICIPANTES_FIXOS = {
  jefte: "dd5340da-77da-4932-805f-93195cb90c7c", // Jefté Sousa
  plinio: "6f187285-ad87-4031-9dff-8c99364ec389", // Plínio Ferreira
} as const;

export type RegistroComissaoFinanciamento = RateioEntrada & {
  processo_id: string;
  mes_previsao: string | null;
  banco_recebido: number | string;
  banco_recebido_em: string | null;
  jefte_pago: number | string; jefte_pago_em: string | null;
  plinio_pago: number | string; plinio_pago_em: string | null;
  indicador_pago: number | string; indicador_pago_em: string | null;
};

export type PapelComissao = "conducao" | "gestao" | "indicacao";
export const PAPEL_COMISSAO: Record<PapelComissao, string> = {
  conducao: "Condução do financiamento",
  gestao: "Participação da gestão",
  indicacao: "Indicação",
};

export type SituacaoParte = "apurar" | "aguardando_banco" | "a_receber" | "pago";
export const SITUACAO_PARTE: Record<SituacaoParte, string> = {
  apurar: "Comissão ainda não apurada",
  aguardando_banco: "Aguardando pagamento do banco",
  a_receber: "Banco pagou · aguardando repasse",
  pago: "Paga",
};

export type ParteComissao = {
  processoId: string;
  papel: PapelComissao;
  usuarioId: string | null;
  corretorId: string | null;
  previsto: number | null;
  pago: number;
  pagoEm: string | null;
  previsao: string | null;
  situacao: SituacaoParte;
};

const n = (v: number | string | null | undefined) => Number(v ?? 0) || 0;

function situacao(r: RegistroComissaoFinanciamento, previsto: number | null, pago: number): SituacaoParte {
  if (previsto === null) return "apurar";
  if (pago >= previsto - 0.005) return "pago";
  return n(r.banco_recebido) >= n(r.comissao_banco) - 0.005 ? "a_receber" : "aguardando_banco";
}

/** Todas as partes de participantes de um registro (sem a da Sacra). */
export function partesDoRegistro(r: RegistroComissaoFinanciamento): ParteComissao[] {
  const apurado = r.comissao_banco !== null && r.comissao_banco !== undefined;
  const rateio = calcularRateioFinanciamento(r);
  const partes: ParteComissao[] = [];
  const montar = (papel: PapelComissao, usuarioId: string | null, corretorId: string | null, valor: number, pago: number | string, pagoEm: string | null) => {
    const previsto = apurado ? valor : null;
    if (apurado && valor <= 0.005 && n(pago) <= 0.005) return;
    partes.push({ processoId: r.processo_id, papel, usuarioId, corretorId, previsto, pago: n(pago), pagoEm, previsao: r.mes_previsao, situacao: situacao(r, previsto, n(pago)) });
  };
  if (r.jefte_conduziu) montar("conducao", PARTICIPANTES_FIXOS.jefte, null, rateio.je, r.jefte_pago, r.jefte_pago_em);
  if (r.jefte_conduziu || r.plinio_direto) montar("gestao", PARTICIPANTES_FIXOS.plinio, null, rateio.pl, r.plinio_pago, r.plinio_pago_em);
  if (r.indicador_id) montar("indicacao", null, r.indicador_id, rateio.ind, r.indicador_pago, r.indicador_pago_em);
  return partes;
}

/** Partes de uma pessoa: pela conta (Jefté/Plínio) ou pelos cadastros de corretor ligados a ela (indicação). */
export function partesDaPessoa(registros: RegistroComissaoFinanciamento[], usuarioId: string, corretorIds: ReadonlySet<string>) {
  return registros.flatMap(partesDoRegistro).filter((p) =>
    (p.usuarioId !== null && p.usuarioId === usuarioId) || (p.corretorId !== null && corretorIds.has(p.corretorId)));
}

export type FiltroComissao = "todas" | "a_receber" | "pagas" | "apurar";
export const FILTROS_COMISSAO: [FiltroComissao, string][] = [
  ["todas", "Todas"], ["a_receber", "A receber"], ["pagas", "Pagas"], ["apurar", "A apurar"],
];
export function lerFiltroComissao(v: unknown): FiltroComissao {
  return FILTROS_COMISSAO.some(([f]) => f === v) ? (v as FiltroComissao) : "todas";
}
export function filtrarPartes(partes: ParteComissao[], filtro: FiltroComissao) {
  return partes.filter((p) =>
    filtro === "todas" ? true :
    filtro === "pagas" ? p.situacao === "pago" :
    filtro === "apurar" ? p.situacao === "apurar" :
    p.situacao === "a_receber" || p.situacao === "aguardando_banco");
}

export function resumoPartes(partes: ParteComissao[]) {
  const centavos = (v: number) => Math.round(v * 100) / 100;
  return {
    aReceber: centavos(partes.filter((p) => p.previsto !== null).reduce((s, p) => s + Math.max(0, (p.previsto ?? 0) - p.pago), 0)),
    recebido: centavos(partes.reduce((s, p) => s + p.pago, 0)),
    aApurar: partes.filter((p) => p.situacao === "apurar").length,
  };
}
