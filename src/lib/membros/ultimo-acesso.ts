/**
 * Último acesso de cada pessoa ao Vitral (Usuários e acessos, só gestão).
 * A data vem do Supabase Auth (`last_sign_in_at`), lida no servidor com a
 * chave administrativa — por isso só registra quando a pessoa faz login,
 * não cada visita com a sessão já aberta.
 */

const FUSO = "America/Sao_Paulo";
const DIA_MS = 24 * 60 * 60 * 1000;
/** A partir de quantos dias sem entrar a tela destaca a pessoa. */
export const DIAS_SEM_ACESSO_ALERTA = 30;

function diaLocal(d: Date) {
  // AAAA-MM-DD no horário de Brasília
  return d.toLocaleDateString("en-CA", { timeZone: FUSO });
}

function hora(d: Date) {
  return d.toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
}

function dataCurta(d: Date, comAno: boolean) {
  return d.toLocaleDateString("pt-BR", {
    timeZone: FUSO,
    day: "2-digit",
    month: "2-digit",
    ...(comAno ? { year: "numeric" } : {}),
  });
}

/** Dias de calendário (Brasília) entre o acesso e agora. */
export function diasDesde(iso: string, agoraIso: string): number {
  const a = Date.parse(`${diaLocal(new Date(iso))}T12:00:00Z`);
  const b = Date.parse(`${diaLocal(new Date(agoraIso))}T12:00:00Z`);
  return Math.max(0, Math.round((b - a) / DIA_MS));
}

export type UltimoAcesso = {
  /** Texto principal, ex.: "Hoje, 14:32", "Ontem, 09:10", "Há 5 dias". */
  rotulo: string;
  /** Data e hora completas para o detalhe/tooltip. */
  completo: string;
  /** Sem entrar há mais de DIAS_SEM_ACESSO_ALERTA dias (ou nunca entrou). */
  alerta: boolean;
  dias: number | null;
};

export function ultimoAcesso(iso: string | null | undefined, agoraIso: string): UltimoAcesso {
  if (!iso || Number.isNaN(Date.parse(iso)))
    return { rotulo: "Nunca entrou", completo: "Ainda não fez login no Vitral", alerta: true, dias: null };
  const d = new Date(iso);
  const dias = diasDesde(iso, agoraIso);
  const mesmoAno = diaLocal(d).slice(0, 4) === diaLocal(new Date(agoraIso)).slice(0, 4);
  const completo = `${dataCurta(d, true)} às ${hora(d)}`;
  let rotulo: string;
  if (dias === 0) rotulo = `Hoje, ${hora(d)}`;
  else if (dias === 1) rotulo = `Ontem, ${hora(d)}`;
  else if (dias < 7) rotulo = `Há ${dias} dias`;
  else rotulo = dataCurta(d, !mesmoAno);
  return { rotulo, completo, alerta: dias > DIAS_SEM_ACESSO_ALERTA, dias };
}

/** Ordena para "quem está há mais tempo sem entrar" primeiro (nunca entrou no topo). */
export function compararPorAcesso(a: string | null | undefined, b: string | null | undefined): number {
  const ta = a ? Date.parse(a) : -Infinity;
  const tb = b ? Date.parse(b) : -Infinity;
  return ta - tb;
}
