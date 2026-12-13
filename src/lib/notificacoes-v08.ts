export type GrupoNotificacao = "atrasadas" | "hoje" | "proximas" | "equipe";
export type FiltroNotificacao = GrupoNotificacao | "todas" | "prazos";
type Aviso = { origem: string; tipo: string; etapa: string; contexto: string; prazo: string };

export function grupoNotificacao(aviso: Aviso): GrupoNotificacao {
  if (aviso.origem === "demanda") return "equipe";
  if (aviso.tipo === "atrasada") return "atrasadas";
  if (aviso.tipo === "hoje") return "hoje";
  return "proximas";
}
function normalizar(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
}
export function contarNotificacoes(avisos: readonly Aviso[]): Record<GrupoNotificacao, number> {
  const contagens = { atrasadas: 0, hoje: 0, proximas: 0, equipe: 0 };
  for (const aviso of avisos) contagens[grupoNotificacao(aviso)]++;
  return contagens;
}
export function filtrarNotificacoes<T extends Aviso>(avisos: readonly T[], filtro: FiltroNotificacao, busca: string): T[] {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean);
  return avisos.filter(aviso => {
    const grupo = grupoNotificacao(aviso);
    const pertence = filtro === "todas" || (filtro === "prazos" ? grupo !== "equipe" : grupo === filtro);
    return pertence && termos.every(termo => normalizar([aviso.etapa, aviso.contexto, aviso.prazo].join(" ")).includes(termo));
  });
}
