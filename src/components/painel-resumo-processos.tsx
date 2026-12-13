import Link from "next/link";
import { AlertTriangle, CalendarClock, CheckCircle2, CircleDollarSign, Clock3, Landmark, type LucideIcon } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { identificacaoProcesso } from "@/lib/identificacao-processo";
import type { Urgencia } from "@/lib/alertas";
import type { ProcessoRow } from "@/components/tabela-processos";

export type PrioridadeResumo = { id: string; processo_id: string; nome: string; urgencia: Urgencia; dias_para_vencer: number | null; data_prevista: string | null; processo?: ProcessoRow };

export function PainelResumoProcessos({ categoria, ativos, encerrados, atrasados, proximos, hoje, volume, prioridades }: { categoria: "venda" | "financiamento"; ativos: number; encerrados: number; atrasados: number; proximos: number; hoje: number; volume: string; prioridades: PrioridadeResumo[] }) {
  const base = categoria === "venda" ? "/vendas" : "/financiamentos";
  return <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <IndicadorResumo
              icon={Clock3}
              label="Processos ativos"
              value={String(ativos)}
              detail={`${encerrados} encerrados no histórico`}
              href={`${base}?aba=andamento`}
            />
            <IndicadorResumo
              icon={AlertTriangle}
              label="Com atraso"
              value={String(atrasados)}
              detail={atrasados ? "Precisam de atenção" : "Nenhum processo atrasado"}
              href={`/calendario?categoria=${categoria}&urgencia=atrasada`}
              tom={atrasados ? "perigo" : "sucesso"}
            />
            <IndicadorResumo
              icon={CalendarClock}
              label="Próximos 7 dias"
              value={String(proximos)}
              detail={`${hoje} vencendo hoje`}
              tom="atencao"
              href={`/calendario?categoria=${categoria}&urgencia=vence_em_breve`}
            />
            <IndicadorResumo
              icon={categoria === "venda" ? CircleDollarSign : Landmark}
              label={categoria === "venda" ? "Volume em negociação" : "Volume financiado"}
              value={volume}
              detail="Soma dos processos ativos"
              href={`${base}?aba=andamento`}
              tom="destaque"
            />
          </div>

          <section className="overflow-hidden rounded-xl border border-border border-t-[3px] border-t-rose-600 bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-border bg-rose-50/60 px-4 py-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-rose-800"><AlertTriangle size={17}/> Prioridades agora</h2>
                <p className="mt-0.5 text-xs text-ink-muted">Etapas vencidas ou com prazo nos próximos 7 dias.</p>
              </div>
              <Link href={`/calendario?categoria=${categoria}`} className="text-xs font-semibold text-brand hover:underline">
                Ver todas
              </Link>
            </div>
            {prioridades.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 size={19} />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">Tudo em dia</p>
                  <p className="text-xs text-ink-muted">Nenhuma etapa exige atenção agora.</p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {prioridades.slice(0, 5).map((prioridade) => {
                  const atrasada = prioridade.urgencia === "atrasada";
                  const venceHoje = prioridade.urgencia === "vence_hoje";
                  const diasParaVencer = prioridade.dias_para_vencer ?? 0;
                  const prazo =
                    diasParaVencer < 0
                      ? `Atrasada há ${Math.abs(diasParaVencer)} dia${Math.abs(diasParaVencer) === 1 ? "" : "s"}`
                      : venceHoje
                        ? "Vence hoje"
                        : `Vence em ${diasParaVencer} dia${diasParaVencer === 1 ? "" : "s"}`;
                  return (
                    <Link
                      key={prioridade.id}
                      href={`/processos/${prioridade.processo_id}#etapa-${prioridade.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition hover:bg-background"
                    >
                      <span className={`h-8 w-8 shrink-0 grid place-items-center rounded-lg ${
                        atrasada ? "bg-rose-100 text-rose-700" : venceHoje ? "bg-amber-100 text-amber-800" : "bg-sky-100 text-sky-800"
                      }`}><Clock3 size={16}/></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{prioridade.nome}</span>
                        <span className="block truncate text-xs text-ink-muted">
                          {prioridade.processo?.imoveis?.endereco ?? identificacaoProcesso(prioridade.processo ?? {}, categoria)}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className={`block text-xs font-semibold ${
                          atrasada ? "text-rose-600" : venceHoje ? "text-amber-700" : "text-sky-700"
                        }`}>{prazo}</span>
                        <span className="block text-[11px] text-ink-muted">
                          {format(parseISO(prioridade.data_prevista!), "dd MMM", { locale: ptBR })}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>


  </>;
}

function IndicadorResumo({
  icon: Icone,
  label,
  value,
  detail,
  href,
  tom = "neutro",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  href: string;
  tom?: "neutro" | "perigo" | "sucesso" | "destaque" | "atencao";
}) {
  const estilos = {
    perigo: { borda: "border-t-rose-600", texto: "text-rose-700", icone: "bg-rose-100 text-rose-700" },
    sucesso: { borda: "border-t-emerald-600", texto: "text-emerald-700", icone: "bg-emerald-100 text-emerald-700" },
    atencao: { borda: "border-t-gold", texto: "text-amber-800", icone: "bg-gold-soft text-amber-800" },
    destaque: { borda: "border-t-sky-600", texto: "text-sky-800", icone: "bg-sky-100 text-sky-800" },
    neutro: { borda: "border-t-brand", texto: "text-brand", icone: "bg-brand-soft text-brand" },
  };
  const estilo = estilos[tom];

  return <Link href={href} className={`group flex min-w-0 items-start justify-between gap-2 rounded-xl border border-border border-t-[3px] bg-surface p-3 shadow-sm transition hover:bg-background ${estilo.borda}`}>
    <div className="min-w-0">
      <p className={`num break-words text-xl font-bold tracking-tight sm:text-2xl ${estilo.texto}`}>{value}</p>
      <p className="mt-1 text-xs font-semibold text-ink sm:text-sm">{label}</p>
      <p className="mt-0.5 text-[11px] text-ink-muted">{detail}</p>
    </div>
    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${estilo.icone}`}><Icone size={17}/></span>
  </Link>;
}
