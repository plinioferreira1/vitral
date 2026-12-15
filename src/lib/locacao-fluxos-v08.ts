/** Agrupamento visual das etapas já cadastradas. Não avança nem altera a rescisão. */
export type EtapaRescisaoV08 = { id: string; nome: string; ordem: number; status: string; data_prevista: string | null };
export const COLUNAS_RESCISAO = [
  { id: "aviso", titulo: "Aviso e comunicação", classe: "border-t-sky-600 bg-sky-50/50 text-sky-800" },
  { id: "vistoria", titulo: "Vistoria e chaves", classe: "border-t-amber-600 bg-amber-50/50 text-amber-800" },
  { id: "debito", titulo: "Débitos e garantia", classe: "border-t-rose-600 bg-rose-50/50 text-rose-800" },
  { id: "encerramento", titulo: "Encerramento e reanúncio", classe: "border-t-emerald-600 bg-emerald-50/50 text-emerald-800" },
  { id: "conferir", titulo: "Conferir etapas", classe: "border-t-slate-500 bg-slate-50 text-slate-700" },
] as const;

export function etapaAtualRescisao(etapas: EtapaRescisaoV08[]) {
  const ordenadas = [...etapas].sort((a, b) => a.ordem - b.ordem);
  const pendente = ordenadas.find(e => e.status !== "concluida") ?? null;
  const concluidas = etapas.filter(e => e.status === "concluida").length;
  const ordem = pendente?.ordem;
  const coluna = ordem === undefined || ordem < 1 || ordem > 9 ? "conferir"
    : ordem <= 3 ? "aviso" : ordem <= 5 ? "vistoria" : ordem <= 8 ? "debito" : "encerramento";
  return { pendente, concluidas, total: etapas.length, coluna };
}

export type ColunaRescisao = typeof COLUNAS_RESCISAO[number]["id"];
const INICIO_COLUNA = { aviso: 1, vistoria: 4, debito: 6, encerramento: 9 } as const;

/** Só altera etapas após confirmação explícita; nunca encerra o contrato por arraste. */
export function planejarMovimentoRescisao(etapas: EtapaRescisaoV08[], destino: string) {
  const ordenadas = [...etapas].sort((a,b) => a.ordem-b.ordem);
  if (ordenadas.length !== 9 || ordenadas.some((e,i) => e.ordem !== i+1 || !["pendente","concluida"].includes(e.status))) return null;
  const inicio = Object.entries(INICIO_COLUNA).find(([id]) => id === destino)?.[1];
  const atual = etapaAtualRescisao(ordenadas).pendente;
  if (!inicio || !atual || etapaAtualRescisao(ordenadas).coluna === destino) return null;
  const avancar = inicio > atual.ordem;
  const alterar = avancar
    ? ordenadas.filter(e => e.ordem < inicio && e.status !== "concluida")
    : ordenadas.filter(e => e.ordem === inicio && e.status === "concluida");
  if (!alterar.length) return null;
  const status = avancar ? "concluida" as const : "pendente" as const;
  const ids = new Set(alterar.map(e => e.id));
  const depois = etapaAtualRescisao(ordenadas.map(e => ids.has(e.id) ? { ...e,status } : e));
  if (!depois.pendente || depois.coluna !== destino) return null;
  return { alterar, status, assinatura: JSON.stringify(ordenadas.map(e => [e.id,e.ordem,e.status])) };
}
