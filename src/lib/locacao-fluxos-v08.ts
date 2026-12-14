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
