/** Comissões das vendas (tabela `comissoes`) vistas pelo Financeiro — funções puras. */

export type Grupo = "sacra" | "equipe" | "parceiros";
export const GRUPOS: Record<Grupo, string> = { sacra: "Sacra", equipe: "Equipe", parceiros: "Parceiros e externos" };

export type SituacaoComissao = "a_pagar" | "parcial" | "paga" | "cancelada";
export const SITUACOES: Record<SituacaoComissao, string> = {
  a_pagar: "Em aberto", parcial: "Parcial", paga: "Paga", cancelada: "Cancelada",
};

export type ComissaoVenda = {
  id: string;
  processoId: string;
  beneficiario: string;
  tipo: string;
  valorPrevisto: number | null;
  valorRecebido: number | null;
  dataPrevista: string | null;
  status: string;
  parcela: string | null;
};

export function grupoDe(tipo: string): Grupo {
  if (tipo === "sacra") return "sacra";
  if (tipo === "corretor") return "equipe";
  return "parceiros";
}

export function situacaoDe(status: string): SituacaoComissao {
  if (status === "cancelada") return "cancelada";
  if (status === "100% pago") return "paga";
  if (status === "50% pago") return "parcial";
  return "a_pagar";
}

/** Quanto ainda falta (nunca negativo). Sem valor recebido informado, a parcial conta como metade paga. */
export function emAberto(c: ComissaoVenda): number {
  const s = situacaoDe(c.status);
  if (s === "paga" || s === "cancelada") return 0;
  const previsto = c.valorPrevisto ?? 0;
  const recebido = c.valorRecebido ?? (s === "parcial" ? previsto / 2 : 0);
  return Math.max(0, Math.round((previsto - recebido) * 100) / 100);
}

export type FiltroSituacao = "abertas" | "pagas" | "canceladas" | "todas";
export function lerFiltros(p: { situacao?: string; grupo?: string; mes?: string }) {
  const situacao: FiltroSituacao = ["abertas", "pagas", "canceladas", "todas"].includes(p.situacao ?? "") ? (p.situacao as FiltroSituacao) : "abertas";
  const grupo: Grupo | "todos" = p.grupo === "sacra" || p.grupo === "equipe" || p.grupo === "parceiros" ? p.grupo : "todos";
  const mes = /^20\d{2}-(0[1-9]|1[0-2])$/.test(p.mes ?? "") ? p.mes! : "";
  return { situacao, grupo, mes };
}

export function filtrar(lista: ComissaoVenda[], f: ReturnType<typeof lerFiltros>) {
  return lista.filter((c) => {
    const s = situacaoDe(c.status);
    if (f.situacao === "abertas" && !(s === "a_pagar" || s === "parcial")) return false;
    if (f.situacao === "pagas" && s !== "paga") return false;
    if (f.situacao === "canceladas" && s !== "cancelada") return false;
    if (f.grupo !== "todos" && grupoDe(c.tipo) !== f.grupo) return false;
    if (f.mes && (c.dataPrevista ?? "").slice(0, 7) !== f.mes) return false;
    return true;
  });
}

/** Totais em aberto por grupo (Sacra = a receber; equipe e parceiros = a pagar). */
export function totaisEmAberto(lista: ComissaoVenda[]) {
  const t: Record<Grupo, number> = { sacra: 0, equipe: 0, parceiros: 0 };
  for (const c of lista) t[grupoDe(c.tipo)] += emAberto(c);
  for (const g of Object.keys(t) as Grupo[]) t[g] = Math.round(t[g] * 100) / 100;
  return t;
}
