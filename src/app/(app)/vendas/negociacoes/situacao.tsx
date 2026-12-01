import { SITUACAO_LABEL, type Negociacao } from "@/lib/negociacoes/regras";

const COR: Record<Negociacao["situacao"], string> = {
  em_andamento: "bg-brand-soft text-brand",
  convertida: "bg-emerald-50 text-emerald-800",
  perdida: "bg-rose-50 text-rose-800",
};

export function SituacaoNegociacao({ situacao }: { situacao: Negociacao["situacao"] }) {
  return (
    <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COR[situacao]}`}>
      {SITUACAO_LABEL[situacao]}
    </span>
  );
}

/** Cor do texto do próximo contato, igual em lista, cartões e detalhe. */
export const TOM_ACOMPANHAMENTO = {
  atrasado: "font-semibold text-rose-800",
  hoje: "font-semibold text-amber-800",
  sem_data: "text-ink-muted",
  futuro: "text-ink",
  encerrada: "text-ink-muted",
} as const;
