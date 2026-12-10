/** "Meus financiamentos": acompanhamento dos financiamentos por responsável (funções puras). */
import { resumoVenda, type EtapaVenda, type VendaCorretor } from "./minhas-vendas";
import { nomeModalidade } from "./processos/modalidade";

export type LinhaFinanciamento = {
  id: string;
  numero_processo: string | null;
  status: string;
  valor_financiado: number | string | null;
  modalidade_financiamento: string | null;
  numero_proposta_contrato: string | null;
  data_assinatura: string | null;
  data_final_contrato: string | null;
  responsavel_id: string | null;
  comprador: { nome: string | null } | null;
  bancos: { nome: string | null } | null;
  imoveis: { endereco: string | null } | null;
  usuarios: { nome: string | null } | null;
  etapas: { id: string; nome: string; status: string; data_prevista: string | null; data_realizada: string | null; ordem: number | null }[] | null;
};

export type ItemFinanciamento = {
  id: string;
  numero: string;
  status: string;
  cliente: string;
  imovel: string | null;
  banco: string;
  modalidade: string | null;
  valorFinanciado: number | null;
  proposta: string | null;
  assinatura: string | null;
  responsavel: string | null;
  etapas: EtapaVenda[];
  checklist: { feitos: number; total: number } | null;
  resumo: ReturnType<typeof resumoVenda>;
};

export type FiltroFinanciamento = "andamento" | "vencidos" | "concluidos" | "todos";
export const FILTROS_FINANCIAMENTO: [FiltroFinanciamento, string][] = [
  ["andamento", "Em andamento"], ["vencidos", "Prazos vencidos"], ["concluidos", "Concluídos"], ["todos", "Todos"],
];
export function lerFiltro(valor: unknown): FiltroFinanciamento {
  return FILTROS_FINANCIAMENTO.some(([f]) => f === valor) ? (valor as FiltroFinanciamento) : "andamento";
}

const ENCERRADOS = ["concluido", "cancelado", "arquivado"];

export function montarItem(
  p: LinhaFinanciamento,
  hoje: string,
  checklist: { feitos: number; total: number } | null = null,
): ItemFinanciamento {
  const etapas: EtapaVenda[] = (p.etapas ?? [])
    .map((e) => ({ id: e.id, nome: e.nome, status: e.status, prevista: e.data_prevista, realizada: e.data_realizada, ordem: e.ordem ?? 0 }))
    .sort((a, b) => a.ordem - b.ordem);
  const comoVenda: VendaCorretor = {
    id: p.id, numero: p.numero_processo ?? "", status: p.status, imovel: p.imoveis?.endereco ?? null,
    comprador: p.comprador?.nome ?? null, vendedor: null, responsavel: p.usuarios?.nome ?? null,
    prazo_contrato: p.data_final_contrato, assinatura_contrato: p.data_assinatura, etapas, atualizacoes: [],
  };
  const valor = p.valor_financiado === null || p.valor_financiado === "" ? null : Number(p.valor_financiado);
  return {
    id: p.id,
    numero: p.numero_processo ?? "Sem número",
    status: p.status,
    cliente: p.comprador?.nome?.trim() || "Cliente não informado",
    imovel: p.imoveis?.endereco ?? null,
    banco: p.bancos?.nome?.trim() || "Banco não informado",
    modalidade: nomeModalidade(p.modalidade_financiamento) ?? null,
    valorFinanciado: valor !== null && Number.isFinite(valor) ? valor : null,
    proposta: p.numero_proposta_contrato,
    assinatura: p.data_assinatura,
    responsavel: p.usuarios?.nome ?? null,
    etapas,
    checklist,
    resumo: resumoVenda(comoVenda, hoje),
  };
}

export function emAndamento(i: ItemFinanciamento) { return !ENCERRADOS.includes(i.status); }
export function comPrazoVencido(i: ItemFinanciamento) { return i.resumo.etapaVencida || i.resumo.contratoVencido; }

export function filtrarFinanciamentos(itens: ItemFinanciamento[], filtro: FiltroFinanciamento) {
  const lista = itens.filter((i) =>
    filtro === "todos" ? true :
    filtro === "concluidos" ? i.status === "concluido" :
    filtro === "vencidos" ? comPrazoVencido(i) :
    emAndamento(i));
  // Mais urgentes primeiro: prazo vencido, depois o próximo prazo mais perto; sem prazo por último.
  return lista.sort((a, b) => {
    const va = comPrazoVencido(a) ? 0 : 1, vb = comPrazoVencido(b) ? 0 : 1;
    if (va !== vb) return va - vb;
    const pa = a.resumo.proximo?.prevista ?? "9999-12-31", pb = b.resumo.proximo?.prevista ?? "9999-12-31";
    return pa.localeCompare(pb) || a.cliente.localeCompare(b.cliente, "pt-BR");
  });
}

export function resumoFinanciamentos(itens: ItemFinanciamento[]) {
  const ativos = itens.filter(emAndamento);
  return {
    andamento: ativos.length,
    vencidos: itens.filter(comPrazoVencido).length,
    valorEmAndamento: ativos.reduce((s, i) => s + (i.valorFinanciado ?? 0), 0),
    concluidos: itens.filter((i) => i.status === "concluido").length,
  };
}

/** Itens de checklist marcados por processo, só contando itens que ainda existem no modelo. */
export function progressoChecklists(itensModelo: readonly string[], marcas: readonly { processo_id: string; item_id: string }[]) {
  const validos = new Set(itensModelo);
  const feitos = new Map<string, Set<string>>();
  for (const m of marcas) {
    if (!validos.has(m.item_id)) continue;
    if (!feitos.has(m.processo_id)) feitos.set(m.processo_id, new Set());
    feitos.get(m.processo_id)!.add(m.item_id);
  }
  return (processoId: string) => validos.size ? { feitos: feitos.get(processoId)?.size ?? 0, total: validos.size } : null;
}
