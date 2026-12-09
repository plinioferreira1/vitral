import Link from "next/link";
import { Calendar, Clock, Building2, Check, ListChecks, WalletCards, ArrowRight, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { KanbanComAbas } from "@/components/kanban-com-abas";
import type { CardKanban, CardPrazo } from "@/components/kanban-processos";
import { DashboardIndicadores, type DashboardIndicadoresDados } from "@/components/dashboard-indicadores";
import { CabecalhoSecao } from "@/components/cabecalho-secao";
import { BotaoEnviar } from "@/components/botao-enviar";
import { AbrirTodosPrazos } from "@/components/abrir-todos-prazos";
import { alternarTarefaMensal } from "@/app/(app)/locacao/actions";
import { ResumoNegociacoes } from "./vendas/negociacoes/resumo";
import { financeirosUrgentes, negociacoesUrgentes, prazosUrgentes, totalAtencao } from "@/lib/inicio-atencao";
import type { Negociacao } from "@/lib/negociacoes/regras";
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
  negociacoes: Negociacao[] | null;
  agenda: Awaited<ReturnType<typeof getEventosCalendario>>;
  podeConfigurar: boolean;
  temVenda: boolean;
  podeEditarNegociacoes: boolean;
  tenantId: string | null;
  hrefProcessos: string;
  hoje: string;
  falhas: { prazos: boolean; tarefas: boolean; debitos: boolean; financeiro: boolean; negociacoes: boolean; agenda: boolean };
};

const COR_PRAZO_FUNDO: Record<CardPrazo["cor"], string> = {
  vermelho: "border-rose-200 bg-rose-50",
  amarelo: "border-amber-200 bg-amber-50",
  neutro: "border-border bg-background",
};
const COR_PRAZO_TEXTO: Record<CardPrazo["cor"], string> = {
  vermelho: "text-rose-700", amarelo: "text-amber-700", neutro: "text-ink-muted",
};
const COR_AGENDA: Record<CategoriaProcesso, string> = {
  venda: "bg-rose-500", financiamento: "bg-indigo-400",
  locacao: "bg-blue-500", marketing: "bg-emerald-500",
};

function TarefaBotao({ tarefa }: { tarefa: TarefaHoje }) {
  return (
    <form action={alternarTarefaMensal}>
      <input type="hidden" name="tarefa_id" value={tarefa.tarefaId} />
      <input type="hidden" name="competencia" value={tarefa.competencia} />
      <input type="hidden" name="concluida_atual" value={String(tarefa.concluida)} />
      {tarefa.statusId && <input type="hidden" name="status_id" value={tarefa.statusId} />}
      <BotaoEnviar aria-label={tarefa.concluida ? "Desmarcar tarefa: " + tarefa.nome : "Concluir tarefa: " + tarefa.nome}
        className="flex min-h-11 w-full min-w-0 items-center gap-2.5 rounded-lg border border-border/70 bg-surface px-3 py-2 text-left text-sm hover:border-brand/40">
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
  quadros, quadroPrazos, indicadores, tarefas, avisosDebitos, financeiro, negociacoes,
  agenda, podeConfigurar, temVenda, podeEditarNegociacoes, tenantId, hrefProcessos, hoje, falhas,
}: Props) {
  const prazos = prazosUrgentes(quadroPrazos ?? []);
  const financeiros = podeConfigurar ? financeirosUrgentes(financeiro.data) : [];
  const tarefasPendentes = tarefas.filter((t) => !t.concluida);
  const tarefasConcluidas = tarefas.filter((t) => t.concluida);
  const negociacoesEmAtencao = temVenda && negociacoes ? negociacoesUrgentes(negociacoes, hoje) : [];
  const total = totalAtencao({
    prazos: prazos.total,
    financeiro: financeiros.reduce((s, item) => s + item.quantidade, 0),
    debitos: avisosDebitos.length,
    negociacoes: negociacoesEmAtencao.length,
    tarefas: tarefasPendentes.length,
  });
  const haFalha = Object.values(falhas).some(Boolean) || (podeConfigurar && financeiro.error);
  const labelPrazosOcultos = prazos.vencidosOcultos > 0
    ? "+ " + prazos.vencidosOcultos + " vencido(s) — ver todos"
    : "+ " + prazos.ocultos + " prazo(s) — ver todos";

  return (
    <div className="w-full min-w-0 space-y-5">
      <section aria-labelledby="atencao-gestao"
        className={total === 0 && !haFalha
          ? "rounded-xl border border-border bg-surface px-4 py-3 shadow-sm"
          : "rounded-xl border border-rose-200 bg-rose-50/40 p-4 shadow-sm sm:p-5"}>
        <div className="flex flex-wrap items-center gap-2">
          <AlertTriangle aria-hidden="true" size={18} className={total ? "text-rose-700" : "text-ink-muted"} />
          <h2 id="atencao-gestao" className="font-semibold text-ink">Atenção</h2>
          <span aria-label={total + " itens que precisam de atenção"} className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-900">
            {total} {total === 1 ? "item" : "itens"}
          </span>
          {total === 0 && !haFalha && <p className="text-sm text-ink-muted">Nada pendente para hoje.</p>}
        </div>
        {(total > 0 || haFalha) && (
          <div className="mt-4 grid min-w-0 gap-3 lg:grid-cols-3">
            <section className="min-w-0 rounded-lg border border-border/70 bg-surface p-3 sm:p-4" aria-labelledby="grupo-prazos">
              <h3 id="grupo-prazos" className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                <Clock size={16} /> Prazos de contrato
                {prazos.vencidos > 0 && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-800">{prazos.vencidos} vencido(s)</span>}
              </h3>
              <div className="space-y-2">
                {prazos.itens.map((card) => (
                  <Link key={card.id} href={"/processos/" + card.id}
                    className={"flex min-h-11 min-w-0 items-start gap-2 rounded-lg border p-3 hover:brightness-95 " + COR_PRAZO_FUNDO[card.cor]}>
                    <span aria-hidden="true" className={card.cor === "vermelho" ? "mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-600" : "mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500"} />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold text-ink">{card.titulo}</span>
                      <span className={"mt-1 block text-xs font-semibold " + COR_PRAZO_TEXTO[card.cor]}>{card.subtitulo}</span>
                    </span>
                  </Link>
                ))}
                {prazos.ocultos > 0 && <AbrirTodosPrazos texto={labelPrazosOcultos} />}
                {prazos.total === 0 && !falhas.prazos && <p className="text-xs text-ink-muted">Nenhum prazo de venda urgente.</p>}
                {falhas.prazos && <AvisoFalha nome="os prazos de venda" />}
              </div>
            </section>

            <section className="min-w-0 rounded-lg border border-border/70 bg-surface p-3 sm:p-4" aria-labelledby="grupo-financeiro">
              <h3 id="grupo-financeiro" className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink"><WalletCards size={16} /> Financeiro e débitos</h3>
              <div className="space-y-2">
                {financeiros.map((item) => (
                  <Link key={item.label} href={item.href}
                    className={"flex min-h-11 items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm hover:border-brand/40 " +
                      (item.vencido ? "border-rose-200 bg-rose-50 text-rose-900" : "border-amber-200 bg-amber-50 text-amber-900")}>
                    <span className="font-medium">{item.label}</span>
                    <strong className="num text-lg">{item.quantidade}</strong>
                  </Link>
                ))}
                {avisosDebitos.map((aviso) => (
                  <Link key={aviso.chave} href={aviso.href}
                    className={"flex min-h-11 items-center rounded-lg border px-3 py-2 text-sm font-medium hover:border-brand/40 " +
                      (aviso.tom === "debito" ? "border-rose-200 bg-rose-50 text-rose-900" : "border-amber-200 bg-amber-50 text-amber-900")}>
                    {aviso.texto}
                  </Link>
                ))}
                {financeiros.length === 0 && avisosDebitos.length === 0 && !falhas.financeiro && !falhas.debitos && !financeiro.error &&
                  <p className="text-xs text-ink-muted">Nenhuma pendência financeira para hoje.</p>}
                {podeConfigurar && (falhas.financeiro || financeiro.error) && <AvisoFalha nome="o financeiro" />}
                {falhas.debitos && <AvisoFalha nome="o controle de débitos" />}
                {podeConfigurar && <Link href="/financeiro" className="inline-flex min-h-11 items-center text-xs font-semibold text-brand underline underline-offset-2">Abrir Financeiro</Link>}
                {avisosDebitos.length > 0 && <Link href="/locacao/debitos" className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand underline underline-offset-2">Controle de Débitos</Link>}
              </div>
            </section>

            <section className="min-w-0 rounded-lg border border-border/70 bg-surface p-3 sm:p-4" aria-labelledby="grupo-negociacoes">
              <h3 id="grupo-negociacoes" className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink"><ListChecks size={16} /> Negociações e tarefas</h3>
              <div className="space-y-2">
                {negociacoesEmAtencao.slice(0, 4).map((negociacao) => (
                  <Link key={negociacao.id} href={"/vendas/negociacoes/" + negociacao.id}
                    className="flex min-h-11 min-w-0 flex-col justify-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 hover:border-rose-400">
                    <strong className="break-words text-sm text-ink">{negociacao.cliente_nome}</strong>
                    <span className="break-words text-xs text-rose-800">
                      {negociacao.data_acompanhamento && negociacao.data_acompanhamento < hoje ? "Contato atrasado" : "Contato hoje"}
                      {negociacao.proxima_acao ? " · " + negociacao.proxima_acao : ""}
                    </span>
                  </Link>
                ))}
                {negociacoesEmAtencao.length > 4 &&
                  <Link className="inline-flex min-h-11 items-center text-xs font-semibold text-brand underline" href="/vendas/negociacoes">
                    + {negociacoesEmAtencao.length - 4} negociações · Ver todas
                  </Link>}
                {tarefasPendentes.map((tarefa) => (
                  <TarefaBotao key={tarefa.tarefaId + ":" + tarefa.competencia} tarefa={tarefa} />
                ))}
                {negociacoesEmAtencao.length === 0 && tarefasPendentes.length === 0 && !falhas.negociacoes && !falhas.tarefas &&
                  <p className="text-xs text-ink-muted">Nenhuma tarefa ou negociação urgente.</p>}
                {falhas.negociacoes && <AvisoFalha nome="as negociações" />}
                {falhas.tarefas && <AvisoFalha nome="as tarefas" />}
              </div>
            </section>
          </div>
        )}
      </section>

      <section aria-labelledby="acompanhamento-gestao" className="space-y-4">
        <h2 id="acompanhamento-gestao" className="text-lg font-semibold text-ink">Acompanhamento</h2>
        {quadros.length > 0 && <DashboardIndicadores indicadores={indicadores} />}
        {falhas.prazos && <AvisoFalha nome="os indicadores de processos" />}
        <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
          {temVenda && tenantId && (
            <div className="min-w-0">
              <ResumoNegociacoes tenantId={tenantId} podeEditar={podeEditarNegociacoes} listaInicial={negociacoes} />
            </div>
          )}
          <section className="min-w-0 rounded-xl border border-border/70 bg-surface p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <CabecalhoSecao icon={Calendar} titulo="Agenda da semana" />
              <Link href="/calendario" className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-brand underline">
                Abrir calendário <ArrowRight size={14} />
              </Link>
            </div>
            {falhas.agenda && <AvisoFalha nome="a agenda" />}
            {agenda.length === 0 && !falhas.agenda && <p className="text-sm text-ink-muted">Nenhum compromisso nos próximos 7 dias.</p>}
            {agenda.length > 0 && (
              <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                {agenda.map((evento) => (
                  <Link key={evento.id} href={evento.href}
                    className="flex min-h-11 min-w-0 items-start gap-3 rounded-lg border border-border/70 bg-background p-3 hover:border-brand/30">
                    <span className="num flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-md bg-surface ring-1 ring-border/70">
                      <b className="text-sm">{evento.data.slice(8, 10)}</b>
                      <span className="text-[9px] uppercase">{format(new Date(evento.data + "T00:00:00"), "MMM")}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block break-words text-sm text-ink">{evento.titulo.replaceAll("—", ":")}</strong>
                      <span className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                        <span aria-hidden="true" className={"h-2 w-2 rounded-full " + COR_AGENDA[evento.categoria]} />
                        {evento.recorrente ? "Tarefa recorrente" : CATEGORIA_LABEL[evento.categoria]}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>

      <section aria-label="Consulta de processos e prazos" className="space-y-3">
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
