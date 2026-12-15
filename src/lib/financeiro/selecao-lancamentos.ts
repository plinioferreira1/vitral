/**
 * Filtros da lista de Lançamentos (Contas a pagar/receber), em um só lugar: a tela e o PDF
 * exportado usam exatamente a mesma seleção e ordem. Função pura.
 */
import { somarDias } from "@/lib/recorrencia";

export type EstadoExibicao = "vencido" | "pago" | "cancelado" | "recorrente" | "pago_parcial" | "pendente";
export type CampoOrdenacao = "descricao" | "pessoa" | "categoria" | "vencimento" | "valor" | "status";
export type ReferenciaFiltro = "hoje" | "dia" | "7dias" | "mes" | "todos";

export type FiltrosLancamentos = {
  tipo?: string; mes?: string; data?: string; q?: string; status?: string; referencia?: string;
  categoria?: string; pessoa?: string; conta_bancaria?: string; unidade?: string; competencia?: string;
  ordenar?: string; direcao?: string; pagina?: string; por_pagina?: string;
};

export type LancamentoFiltravel = {
  id: string;
  descricao: string;
  valor: number | string;
  vencimento: string;
  competencia: string | null;
  status: string;
  recorrencia_id: string | null;
  pessoa_id: string | null;
  categoria_id: string | null;
  unidade_id: string | null;
  conta_bancaria_id: string | null;
  financeiro_pessoas: { nome: string } | null;
  financeiro_categorias: { nome: string } | null;
};

export function estadoExibicao(l: { status: string; vencimento: string; recorrencia_id: string | null }, hoje: string): EstadoExibicao {
  if (l.status === "cancelado") return "cancelado";
  if (l.status === "pago") return "pago";
  const aberto = l.status === "pendente" || l.status === "pago_parcial";
  if (aberto && l.vencimento < hoje) return "vencido";
  if (aberto && l.recorrencia_id) return "recorrente";
  if (l.status === "pago_parcial") return "pago_parcial";
  return "pendente";
}

export function normalizarReferencia(valor?: string): ReferenciaFiltro {
  return valor === "dia" || valor === "7dias" || valor === "mes" || valor === "todos" ? valor : "hoje";
}

const emAberto = (s: string) => s === "pendente" || s === "pago_parcial";

export function selecionarLancamentos<T extends LancamentoFiltravel>(todos: T[], f: FiltrosLancamentos, hoje: string) {
  const competenciaMes = f.mes && /^20\d{2}-(0[1-9]|1[0-2])$/.test(f.mes) ? f.mes : hoje.slice(0, 7);
  const ano = Number(competenciaMes.slice(0, 4));
  const mes = Number(competenciaMes.slice(5, 7));
  const inicioMes = `${competenciaMes}-01`;
  const fimMes = new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10);
  const referencia = normalizarReferencia(f.referencia ?? (f.status === "vencido" ? "todos" : undefined));
  const fim7Dias = somarDias(hoje, 7);
  const diaSelecionado = f.data && /^20\d{2}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(f.data) ? f.data : hoje;

  const naReferencia = (l: T) => {
    if (referencia === "todos") return true;
    if (referencia === "hoje") return l.vencimento === hoje;
    if (referencia === "dia") return l.vencimento === diaSelecionado;
    if (referencia === "7dias") return l.vencimento > hoje && l.vencimento <= fim7Dias;
    return l.vencimento >= inicioMes && l.vencimento <= fimMes;
  };

  const todosNosFiltros = todos.filter((l) => {
    if (f.categoria && l.categoria_id !== f.categoria) return false;
    if (f.pessoa && l.pessoa_id !== f.pessoa) return false;
    if (f.conta_bancaria && l.conta_bancaria_id !== f.conta_bancaria) return false;
    if (f.unidade && l.unidade_id !== f.unidade) return false;
    if (f.competencia && (l.competencia ?? l.vencimento).slice(0, 7) !== f.competencia) return false;
    if (f.q) {
      const termo = f.q.toLowerCase();
      const combinado = `${l.descricao} ${l.financeiro_pessoas?.nome ?? ""} ${l.financeiro_categorias?.nome ?? ""}`.toLowerCase();
      if (!combinado.includes(termo)) return false;
    }
    return true;
  });

  const baseReferencia = todosNosFiltros.filter(naReferencia);
  const filtrados = baseReferencia.filter((l) => {
    if (f.status === "sem_categoria") return l.categoria_id === null && (l.status === "pago" || l.status === "pago_parcial");
    if (f.status === "em_aberto") return emAberto(l.status);
    if (f.status === "recorrente") return !!l.recorrencia_id && emAberto(l.status);
    if (f.status) return f.status === "vencido" ? estadoExibicao(l, hoje) === "vencido" : l.status === f.status;
    return l.status !== "cancelado";
  });

  const ordenar = (["descricao", "pessoa", "categoria", "vencimento", "valor", "status"].includes(f.ordenar ?? "") ? f.ordenar : "vencimento") as CampoOrdenacao;
  const direcao: "asc" | "desc" = f.direcao === "desc" ? "desc" : "asc";
  const sinal = direcao === "asc" ? 1 : -1;
  const chave = (l: T): string | number => {
    switch (ordenar) {
      case "descricao": return l.descricao.toLowerCase();
      case "pessoa": return (l.financeiro_pessoas?.nome ?? "").toLowerCase();
      case "categoria": return (l.financeiro_categorias?.nome ?? "").toLowerCase();
      case "valor": return Number(l.valor);
      case "status": return estadoExibicao(l, hoje);
      default: return l.vencimento;
    }
  };
  const lancamentos = [...filtrados].sort((a, b) => {
    const va = chave(a), vb = chave(b);
    return va < vb ? -sinal : va > vb ? sinal : 0;
  });

  return { lancamentos, baseReferencia, todosNosFiltros, referencia, diaSelecionado, competenciaMes, inicioMes, fimMes, ordenar, direcao };
}
