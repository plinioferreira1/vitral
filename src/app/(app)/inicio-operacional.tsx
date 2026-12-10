import Link from "next/link";
import { Calendar, Clock, Building2, Check, ListChecks, ArrowRight, AlertCircle, FileClock, Wallet } from "lucide-react";
import { format } from "date-fns";
import { KanbanComAbas } from "@/components/kanban-com-abas";
import type { CardKanban, CardPrazo } from "@/components/kanban-processos";
import { DashboardIndicadores, type DashboardIndicadoresDados } from "@/components/dashboard-indicadores";
import { CabecalhoSecao } from "@/components/cabecalho-secao";
import { BotaoEnviar } from "@/components/botao-enviar";
import { AbrirTodosPrazos } from "@/components/abrir-todos-prazos";
import { alternarTarefaMensal } from "@/app/(app)/locacao/actions";
import { financeirosUrgentes, prazosUrgentes } from "@/lib/inicio-atencao";
import type { AvisoDebitos } from "@/lib/debitos/regras";
import type { obterPrioridadesFinanceiras } from "@/lib/prioridades-inicio";
import type { getEventosCalendario } from "@/lib/queries";
import { CATEGORIA_LABEL, type CategoriaProcesso } from "@/lib/types";

type TarefaHoje = {
  tarefaId: string;
  nome: string;
  competencia: string;
  statusId: string | null;
  concluida: boolean;
};

type Quadro = {
  categoria: CategoriaProcesso;
  titulo: string;
  colunas: string[];
  cards: CardKanban[];
  stats: { total: number };
};

type Props = {
  quadros: Quadro[];
  quadroPrazos: CardPrazo[] | null;
  indicadores: DashboardIndicadoresDados;
  tarefas: TarefaHoje[];
  avisosDebitos: AvisoDebitos[];
  financeiro: Awaited<ReturnType<typeof obterPrioridadesFinanceiras>>;
  agenda: Awaited<ReturnType<typeof getEventosCalendario>>;
  podeConfigurar: boolean;
  hrefProcessos: string;
  falhas: { prazos: boolean; tarefas: boolean; debitos: boolean; financeiro: boolean; agenda: boolean };
};

const COR_PRAZO_FUNDO: Record<CardPrazo["cor"], string> = {
  vermelho: "border-rose-200 bg-rose-50",
  amarelo: "border-amber-200 bg-amber-50",
  neutro: "border-border bg-background",
};
const COR_PRAZO_TEXTO: Record<CardPrazo["cor"], string> = {
  vermelho: "text-rose-700", amarelo: "text-amber-700", neutro: "text-ink-muted",
};

function TarefaBotao({ tarefa }: { tarefa: TarefaHoje }) {
  return (
    <form action={alternarTarefaMensal}>
      <input type="hidden" name="tarefa_id" value={tarefa.tarefaId} />
      <input type="hidden" name="competencia" value={tarefa.competencia} />
      <input type="hidden" name="concluida_atual" value={String(tarefa.concluida)} />
      {tarefa.statusId && <input type="hidden" name="status_id" value={tarefa.statusId} />}
      <BotaoEnviar aria-label={tarefa.concluida ? "Desmarcar tarefa: " + tarefa.nome : "Concluir tarefa: " + tarefa.nome}
        className="flex min-h-11 w-full min-w-0 items-center gap-2.5 rounded-md border-0 bg-transparent px-2 py-2 text-left text-sm hover:bg-background">
        <span aria-hidden="true" className={tarefa.concluida
          ? "flex h-5 w-5 shrink-0 items-center justify-center rounded border border-brand bg-brand text-white"
          : "flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border-strong bg-background"}>
          {tarefa.concluida && <Check size={12} strokeWidth={3} />}
        </span>
        <span className={tarefa.concluida ? "break-words text-ink-muted line-through" : "break-words text-ink"}>
          {tarefa.nome}
        </span>
      </BotaoEnviar>
    </form>
  );
}

function AvisoFalha({ nome }: { nome: string }) {
  return <p role="alert" className="mt-2 text-xs text-rose-700">Não foi possível carregar {nome}. Abra a área correspondente para conferir.</p>;
}

export function InicioOperacional({
  quadros, quadroPrazos, indicadores, tarefas, avisosDebitos, financeiro,
  agenda, podeConfigurar, hrefProcessos, falhas,
}: Props) {
  const prazos = prazosUrgentes(quadroPrazos ?? [], 3);
  const financeiros = podeConfigurar ? financeirosUrgentes(financeiro.data) : [];
  const tarefasPendentes = tarefas.filter((t) => !t.concluida);
  const tarefasConcluidas = tarefas.filter((t) => t.concluida);
  const totalFinanceiro = financeiros.reduce((sum, item) => sum + item.quantidade, 0) + avisosDebitos.length;
  const haFalha = Object.values(falhas).some(Boolean) || (podeConfigurar && financeiro.error);
  const totalUrgente = prazos.total + totalFinanceiro;
  const labelPrazosOcultos = prazos.ocultos > 0 ? "+ " + prazos.ocultos + " prazos · Ver todos" : "Ver todos os prazos";

  return (
    <div className="mx-auto w-full min-w-0 max-w-screen-2xl space-y-5 overflow-x-clip">
      <section aria-labelledby="atencao-gestao" className="w-full min-w-0 max-w-full space-y-3">
        <div className="flex w-full min-w-0 flex-col items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
          <h2 id="atencao-gestao" className="flex min-w-0 flex-wrap items-center gap-2 text-base font-semibold tracking-tight text-ink">
            <AlertCircle size={18} className={totalUrgente ? "text-brand" : "text-ink-muted"} />
            Requer atenção
            {totalUrgente > 0 && <span className="ml-1 text-xs font-medium text-ink-muted">{totalUrgente} pendência(s)</span>}
          </h2>
          <span className="flex max-w-full min-w-0 flex-wrap items-center sm:ml-auto"><AbrirTodosPrazos texto="Consultar todos os prazos" /></span>
        </div>
        {totalUrgente === 0 && !haFalha && (
          <div className="flex min-h-12 items-center gap-2 rounded-xl border border-border/70 bg-surface px-4 text-sm text-ink-muted">
            <Check size={16} className="text-emerald-600" /> Sem prazos de conclusão ou compromissos financeiros urgentes.
          </div>
        )}
        {(prazos.total > 0 || falhas.prazos) && (
          <section className="min-w-0 rounded-xl border border-border/70 bg-surface px-4 py-4 sm:px-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <FileClock size={15} /> Prazos contratuais a conferir
              </h3>
              {prazos.vencidos > 0 && <span className="text-xs font-medium text-rose-700">{prazos.vencidos} em atraso</span>}
            </div>
            <div className="divide-y divide-border/50">
              {prazos.itens.map((card) => (
                <Link key={card.id} href={"/processos/" + card.id}
                  className="group flex min-h-14 min-w-0 items-center gap-3 py-3 transition-colors hover:text-brand">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background text-brand"><FileClock size={17}/></span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-semibold text-ink">{card.titulo}</span>
                    <span className="mt-0.5 block break-words text-xs text-ink-muted">{card.subtitulo}</span>
                  </span>
                  <span className={"shrink-0 text-xs font-semibold " + (card.cor === "vermelho" ? "text-rose-700" : "text-amber-700")}>
                    {card.cor === "vermelho" ? "Vencido" : "Em breve"}
                  </span>
                  <ArrowRight size={15} className="hidden shrink-0 text-ink-muted sm:block" />
                </Link>
              ))}
            </div>
            {prazos.ocultos > 0 && <AbrirTodosPrazos texto={labelPrazosOcultos} />}
            {falhas.prazos && <AvisoFalha nome="os prazos dos contratos" />}
          </section>
        )}
        {(financeiros.length > 0 || avisosDebitos.length > 0 || (podeConfigurar && (falhas.financeiro || financeiro.error)) || falhas.debitos) && (
          <section className="min-w-0 rounded-xl border border-border/70 bg-surface px-4 py-4 sm:px-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <Wallet size={15} /> Financeiro e débitos
              </h3>
              {podeConfigurar && <Link href="/financeiro" className="inline-flex min-h-11 items-center text-xs font-medium text-brand hover:underline">Abrir Financeiro <ArrowRight size={13} className="ml-1"/></Link>}
            </div>
            <div className="divide-y divide-border/50">
              {financeiros.map((item) => (
                <Link key={item.label} href={item.href} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm hover:text-brand">
                  <span className="font-medium">{item.label}</span>
                  <span className="shrink-0 text-xs font-semibold text-rose-700">{item.quantidade} pendente(s)</span>
                </Link>
              ))}
              {avisosDebitos.map((aviso) => (
                <Link key={aviso.chave} href={aviso.href} className="flex min-h-12 items-center justify-between gap-2 py-2 text-sm hover:text-brand">
                  <span className="font-medium">{aviso.texto}</span>
                  <ArrowRight size={15} className="shrink-0 text-ink-muted"/>
                </Link>
              ))}
            </div>
            {podeConfigurar && (falhas.financeiro || financeiro.error) && <AvisoFalha nome="o financeiro" />}
            {falhas.debitos && <AvisoFalha nome="o controle de débitos" />}
          </section>
        )}
      </section>

      <section aria-labelledby="acompanhamento-gestao" className="min-w-0 space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="acompanhamento-gestao" className="text-base font-semibold tracking-tight text-ink">Acompanhamento</h2>
          <span className="text-xs text-ink-muted">Visão geral dos processos</span>
        </div>
        <div className="grid min-w-0 grid-cols-2 overflow-hidden rounded-xl border border-border/70 bg-surface sm:grid-cols-4">
          {[
            { label: "Processos em andamento", valor: indicadores.andamento.valor, cor: "text-ink" },
            { label: "Prazos a conferir", valor: prazos.total, cor: prazos.vencidos > 0 ? "text-rose-700" : "text-ink" },
            { label: "Financeiro e débitos", valor: totalFinanceiro, cor: "text-ink" },
            { label: "Tarefas do dia", valor: tarefasPendentes.length, cor: "text-ink" },
          ].map((item) => (
            <div key={item.label} className="min-w-0 border-b border-r border-border/60 px-4 py-4 last:border-r-0 sm:border-b-0">
              <strong className={"block text-2xl font-semibold tracking-tight tabular-nums " + item.cor}>{item.valor}</strong>
              <span className="mt-1 block text-xs text-ink-muted">{item.label}</span>
            </div>
          ))}
        </div>
        <details className="group min-w-0 rounded-lg border border-border/70 bg-surface">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 text-xs font-semibold text-brand">
            Indicadores detalhados das etapas <span className="text-ink-muted">⌄</span>
          </summary>
          <div className="border-t border-border/70 p-3">
            {quadros.length > 0 && <DashboardIndicadores indicadores={indicadores} />}
            {falhas.prazos && <AvisoFalha nome="os indicadores de processos" />}
          </div>
        </details>
        <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
          <section id="tarefas-do-dia" className="scroll-mt-8 min-w-0 rounded-xl border border-border/70 bg-surface p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink"><ListChecks size={16} className="text-ink-muted" />Tarefas do dia</h3>
              <span className="text-xs text-ink-muted">{tarefasConcluidas.length} de {tarefas.length} concluídas</span>
            </div>
            {falhas.tarefas && <AvisoFalha nome="as tarefas" />}
            {tarefas.length === 0 && !falhas.tarefas && <p className="py-4 text-sm text-ink-muted">Nenhuma tarefa recorrente para hoje.</p>}
            <div className="divide-y divide-border/50">
              {[...tarefasPendentes, ...tarefasConcluidas].map((tarefa) => (
                <div key={tarefa.tarefaId + ":" + tarefa.competencia} className="py-1">
                  <TarefaBotao tarefa={tarefa} />
                </div>
              ))}
            </div>
          </section>
          <section className="min-w-0 rounded-xl border border-border/70 bg-surface p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink"><Calendar size={16} className="text-ink-muted" />Agenda da semana</h3>
              <Link href="/calendario" className="inline-flex min-h-11 items-center text-xs font-semibold text-brand hover:underline">
                Abrir calendário <ArrowRight size={13} className="ml-1" />
              </Link>
            </div>
            {falhas.agenda && <AvisoFalha nome="a agenda" />}
            {agenda.length === 0 && !falhas.agenda && <p className="py-4 text-sm text-ink-muted">Nenhum compromisso nos próximos 7 dias.</p>}
            <div className="divide-y divide-border/50">
              {agenda.map((evento) => (
                <Link key={evento.id} href={evento.href} className="flex min-h-14 min-w-0 items-center gap-3 py-3 hover:text-brand">
                  <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-background text-ink ring-1 ring-border/60">
                    <b className="text-sm leading-none">{evento.data.slice(8,10)}</b>
                    <small className="mt-1 text-[9px] uppercase text-ink-muted">{format(new Date(evento.data+"T00:00:00"),"MMM")}</small>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-medium">{evento.titulo.replaceAll("—", ":")}</span>
                    <span className="mt-1 block text-xs text-ink-muted">
                      {evento.recorrente ? "Tarefa recorrente" : CATEGORIA_LABEL[evento.categoria]}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>

      </section>

      <section aria-label="Consulta de processos e prazos" className="min-w-0 max-w-full space-y-3">
        <h2 className="text-lg font-semibold text-ink">Consulta</h2>
        <details className="group min-w-0 rounded-xl border border-border/70 bg-surface shadow-sm">
          <summary className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl p-4 font-semibold text-ink hover:bg-background">
            <Building2 size={17} /> Operação em andamento
            <span className="ml-auto text-xs font-normal text-ink-muted">{quadros.reduce((s, q) => s + q.stats.total, 0)} processos</span>
          </summary>
          <div className="min-w-0 space-y-4 border-t border-border p-4">
            <div className="flex justify-end">
              <Link href={hrefProcessos} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand underline">
                Ver processos <ArrowRight size={14} />
              </Link>
            </div>
            {quadros.length > 0 ? (
              <KanbanComAbas quadros={quadros.map((q) => ({
                id: q.categoria, titulo: q.titulo, total: q.stats.total, colunas: q.colunas, cards: q.cards,
              }))} />
            ) : <p className="text-sm text-ink-muted">Nenhum quadro de operação disponível.</p>}
            {tarefasConcluidas.length > 0 && (
              <div className="space-y-2 border-t border-border pt-4" id="tarefas-do-dia">
                <h3 className="text-sm font-semibold text-ink">Tarefas concluídas hoje · marque para reabrir</h3>
                {tarefasConcluidas.map((tarefa) => <TarefaBotao key={tarefa.tarefaId + ":" + tarefa.competencia} tarefa={tarefa} />)}
              </div>
            )}
          </div>
        </details>
        <details id="todos-prazos-finais" className="group scroll-mt-5 min-w-0 rounded-xl border border-border/70 bg-surface shadow-sm">
          <summary className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl p-4 font-semibold text-ink hover:bg-background">
            <Clock size={17} /> Todos os prazos finais ({quadroPrazos?.length ?? 0})
          </summary>
          <div className="border-t border-border p-4">
            <p className="mb-3 flex flex-wrap gap-3 text-xs text-ink-muted" aria-label="Legenda dos prazos">
              <span>🔴 Vencido</span><span>🟡 Hoje ou até 7 dias</span><span>⚪ Mais de 7 dias</span>
            </p>
            {(!quadroPrazos || quadroPrazos.length === 0) && <p className="text-sm text-ink-muted">Nenhum prazo cadastrado.</p>}
            <div className="max-h-[480px] space-y-2 overflow-y-auto">
              {quadroPrazos?.map((card) => (
                <Link key={card.id} href={"/processos/" + card.id}
                  className={"flex min-h-11 items-center gap-2 rounded-lg border p-3 hover:brightness-95 " + COR_PRAZO_FUNDO[card.cor]}>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-medium text-ink">{card.titulo}</span>
                    <span className={"block text-xs font-semibold " + COR_PRAZO_TEXTO[card.cor]}>{card.subtitulo}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </details>
      </section>
    </div>
  );
}
