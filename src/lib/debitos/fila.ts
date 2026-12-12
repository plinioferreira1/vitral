import type { TipoVerificacao, StatusVerificacao } from "./regras";

type Encargo = { tipo: TipoVerificacao; status: StatusVerificacao; competencia: string; verificado_em?: string | null };
export type ParcelaFila = {
  tipo: TipoVerificacao;
  competencia: string;
  valor: number | null;
  referencia: string | null;
  parcela: string | null;
  situacao: string | null;
};

export function resumirUnidade(parcelas: ParcelaFila[], encargos: Encargo[], esperaIptu: boolean, esperaCondominio: boolean) {
  const origem = parcelas.filter(p => !["sacra_paga", "boleto_lancado", "recuperado", "pago_na_origem"].includes(p.situacao ?? ""));
  const recuperar = parcelas.filter(p => ["sacra_paga", "boleto_lancado"].includes(p.situacao ?? ""));
  const faltantes = encargos.filter(e => e.status === "com_debitos" && !parcelas.some(p => p.tipo === e.tipo && p.competencia === e.competencia));
  const tiposPendentes = new Set(encargos.filter(e => e.status === "pendente" || e.status === "aguardando_administradora").map(e => e.tipo));
  if (esperaIptu) tiposPendentes.add("iptu_tlp");
  if (esperaCondominio) tiposPendentes.add("condominio");
  const pendente = tiposPendentes.size > 0;
  const somar = (lista: ParcelaFila[]) => lista.reduce((soma, p) => soma + Math.round((p.valor ?? 0) * 100), 0) / 100;
  const totalPorTipo = (tipo: TipoVerificacao) => somar(origem.filter(p => p.tipo === tipo));
  const tiposConfirmados = [...new Set([...origem.map(p => p.tipo), ...faltantes.map(p => p.tipo)])];
  return {
    origem, recuperar, tiposConfirmados, tiposPendentes: [...tiposPendentes], pendente,
    confirmado: tiposConfirmados.length > 0,
    emDia: !tiposConfirmados.length && !pendente && !recuperar.length,
    ultima: encargos.map(e => e.verificado_em).filter(Boolean).sort().at(-1) ?? null,
    valorOrigem: somar(origem),
    valorRecuperar: somar(recuperar),
    condominio: totalPorTipo("condominio"),
    iptu: totalPorTipo("iptu_tlp"),
    faltaValor: faltantes.length > 0 || origem.some(p => p.valor === null),
  };
}
export const ETAPAS_DEBITO = {
  guia_enviada: "Guia enviada",
  sacra_a_pagar: "A pagar pela Sacra",
  sacra_paga: "A lançar no boleto",
  boleto_lancado: "A recuperar",
  recuperado: "Recuperado",
  pago_na_origem: "Pago na origem",
} as const;

export function situacaoOperacional(valor: string | null): keyof typeof ETAPAS_DEBITO | null {
  return valor && Object.hasOwn(ETAPAS_DEBITO, valor) ? valor as keyof typeof ETAPAS_DEBITO : null;
}

export function acoesDoDebito(valor: string | null, temGuia: boolean): (keyof typeof ETAPAS_DEBITO)[] {
  switch (situacaoOperacional(valor)) {
    case "recuperado":
    case "pago_na_origem": return [];
    case "boleto_lancado": return ["recuperado"];
    case "sacra_paga": return ["boleto_lancado"];
    case "sacra_a_pagar": return ["sacra_paga", "pago_na_origem"];
    default: return temGuia ? ["guia_enviada", "sacra_a_pagar", "pago_na_origem"] : ["pago_na_origem"];
  }
}
