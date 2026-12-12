import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Check, ListChecks } from "lucide-react";
import { alternarTarefaMensal } from "@/app/(app)/locacao/actions";
import { BotaoEnviar } from "@/components/botao-enviar";
import type { TarefaLocacao } from "@/lib/tarefas-locacao";

function Linhas({ tarefas, hoje }: { tarefas: TarefaLocacao[]; hoje?: string }) {
  return tarefas.map(t => (
    <form key={t.tarefaId + ":" + t.competencia} action={alternarTarefaMensal} className="border-t border-border">
      <input type="hidden" name="tarefa_id" value={t.tarefaId} />
      <input type="hidden" name="competencia" value={t.competencia} />
      <input type="hidden" name="concluida_atual" value={String(t.concluida)} />
      {t.statusId && <input type="hidden" name="status_id" value={t.statusId} />}
      <BotaoEnviar
        aria-label={(t.concluida ? "Reabrir tarefa: " : "Concluir tarefa: ") + t.nome + (hoje ? ", " + format(parseISO(t.data), "dd/MM") : "")}
        className="flex min-h-[54px] w-full min-w-0 items-center gap-3 bg-transparent px-3 py-2.5 text-left text-xs hover:bg-background"
      >
        <span aria-hidden="true" className={"grid size-[18px] shrink-0 place-items-center rounded border " + (t.concluida ? "border-brand bg-brand text-white" : "border-border-strong bg-surface")}>
          {t.concluida && <Check size={12}/>}
        </span>
        <span className={"min-w-0 flex-1 break-words " + (t.concluida ? "text-ink-muted line-through" : "font-semibold text-ink")}>{t.nome}</span>
        {hoje && <span className={"shrink-0 text-xs " + (!t.concluida && t.data < hoje ? "font-medium text-amber-800" : "text-ink-muted")}>
          {t.data === hoje ? "Hoje" : format(parseISO(t.data), "dd/MM")}
        </span>}
      </BotaoEnviar>
    </form>
  ));
}

export function CartaoTarefasLocacao({ tarefas, titulo, id, hoje, agrupar = false, erro = false, href, vazio }: {
  tarefas: TarefaLocacao[]; titulo: string; id?: string; hoje?: string; agrupar?: boolean;
  erro?: boolean; href?: string; vazio: string;
}) {
  const concluidas = tarefas.filter(t => t.concluida);
  const abertas = tarefas.filter(t => !t.concluida);
  const mostrar = agrupar && hoje ? abertas.filter(t => t.data <= hoje) : abertas;
  const futuras = agrupar && hoje ? abertas.filter(t => t.data > hoje) : [];

  return (
    <section id={id} className="min-w-0 scroll-mt-4 overflow-hidden rounded-xl border border-border border-t-[3px] border-t-brand bg-surface shadow-sm">
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 bg-brand-soft/45 px-3 py-2.5 text-brand">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-bold">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-white/70"><ListChecks size={17} aria-hidden="true" /></span>{titulo}
        </h2>
        {!erro && <span className="rounded-full bg-white/70 px-2 py-1 text-xs font-medium">{href ? abertas.length + " pendente(s)" : concluidas.length + " de " + tarefas.length + " concluídas"}</span>}
      </header>
      {erro ? <p role="alert" className="p-3 text-xs text-rose-700">Não foi possível carregar as tarefas.</p> :
        !mostrar.length && (agrupar || !tarefas.length) ? <p className="p-3 text-xs text-ink-muted">{vazio}</p> : null}
      <Linhas tarefas={agrupar ? mostrar : [...mostrar, ...concluidas]} hoje={hoje}/>
      {agrupar && ([["Próximas", futuras], ["Concluídas", concluidas]] as const).map(([rotulo, itens]) => itens.length > 0 && (
        <details key={rotulo} className="border-t border-border">
          <summary className="cursor-pointer px-3 py-3 text-xs font-semibold text-ink-muted hover:text-brand">{rotulo} ({itens.length})</summary>
          <Linhas tarefas={itens} hoje={hoje}/>
        </details>
      ))}
      {href && <Link href={href} className="block border-t border-border px-3 py-3 text-xs font-semibold text-brand hover:underline">Ver tarefas do mês em Locação</Link>}
    </section>
  );
}
