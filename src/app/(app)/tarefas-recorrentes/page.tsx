import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { ContextoConfiguracao } from "@/components/contexto-configuracao";
import { createClient } from "@/lib/supabase/server";
import {
  adicionarTarefaRecorrente,
  editarTarefaRecorrente,
  removerTarefaRecorrente,
  vincularRotinaLocacao,
} from "./actions";
import { BotaoEnviar } from "@/components/botao-enviar";

interface TarefaRow {
  id: string;
  nome: string;
  regra: string | null;
  tipo_regra: string;
  dia_fixo: number | null;
  periodicidade: string;
  ordem: number;
}

const TIPO_REGRA_LABEL: Record<string, string> = {
  primeiro_dia_util: "1º dia útil do mês",
  dia_fixo: "Dia fixo do mês",
  toda_segunda: "Toda segunda-feira",
  primeira_segunda: "Primeira segunda-feira do mês",
};

export default async function TarefasRecorrentesPage() {
  const supabase = await createClient();
  const { data: tarefas } = await supabase
    .from("tarefas_mensais")
    .select("id, nome, regra, tipo_regra, dia_fixo, periodicidade, ordem")
    .order("ordem", { ascending: true });

  const [{ data: equipe }, { data: vinculos, error: erroVinculos }] = await Promise.all([
    supabase.from("usuarios").select("id,nome").eq("ativo", true).order("nome"),
    (supabase as unknown as SupabaseClient).from("tarefas_mensais")
      .select("id,recorrencia_demanda_id").not("recorrencia_demanda_id", "is", null),
  ]);
  const vinculadas = new Set((vinculos ?? []).map(v => v.id));
  const rows = (tarefas ?? []) as TarefaRow[];

  return (
    <div className="mx-auto w-full min-w-0 space-y-6">
      <ContextoConfiguracao />
      <CabecalhoPagina titulo="Rotinas de locação" descricao="Defina o responsável para que as ocorrências sejam distribuídas na fila normal de Demandas." />

      <form
        action={adicionarTarefaRecorrente}
        className="space-y-3 rounded-2xl border border-border/70 bg-surface shadow-sm p-4"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Nova tarefa
        </p>
        <input
          name="nome"
          required
          placeholder="Nome da tarefa"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand"
        />
        <div className="flex flex-wrap items-center gap-2">
          <SeletorRegra />
          <BotaoEnviar
            className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            Adicionar
          </BotaoEnviar>
        </div>
      </form>

      <div className="rounded-2xl border border-border/70 bg-surface shadow-sm">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-ink-muted">Nenhuma tarefa cadastrada.</p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((t) => (
              <li key={t.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-ink">{t.nome}</p>
                    <p className="text-xs text-ink-muted">
                      {TIPO_REGRA_LABEL[t.tipo_regra]}
                      {t.tipo_regra === "dia_fixo" && t.dia_fixo ? ` (dia ${t.dia_fixo})` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <details key={`${t.id}-${t.nome}-${t.tipo_regra}-${t.dia_fixo}`} className="relative">
                      <summary className="cursor-pointer list-none rounded-md p-1.5 text-ink-muted hover:bg-background">
                        ✎
                      </summary>
                      <form
                        action={editarTarefaRecorrente}
                        className="absolute right-0 z-10 mt-1 w-72 space-y-2 rounded-md border border-border bg-surface p-3 shadow-md"
                      >
                        <input type="hidden" name="id" value={t.id} />
                        <input
                          name="nome"
                          defaultValue={t.nome}
                          className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                        />
                        <SeletorRegra tipoAtual={t.tipo_regra} diaFixoAtual={t.dia_fixo} />
                        <BotaoEnviar
                          className="w-full rounded-md bg-brand px-2 py-1.5 text-xs font-medium text-white hover:opacity-90"
                        >
                          Salvar
                        </BotaoEnviar>
                      </form>
                    </details>
                    {!vinculadas.has(t.id) && <form action={removerTarefaRecorrente}>
                      <input type="hidden" name="id" value={t.id} />
                      <BotaoEnviar
                        aria-label={`Remover ${t.nome}`}
                        className="rounded-md p-1.5 text-ink-muted hover:bg-background hover:text-rose-600"
                      >
                        🗑
                      </BotaoEnviar>
                    </form>}
                  </div>
                </div>
                {vinculadas.has(t.id) ? <Link href="/demandas" className="mt-2 inline-flex text-xs font-semibold text-brand">Vinculada a Demandas ↗</Link> :
                  !erroVinculos && <form action={vincularRotinaLocacao} className="mt-2 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={t.id} />
                    <label className="grid gap-1 text-xs text-ink-muted">Responsável pela rotina
                      <select required name="responsavel_id" defaultValue="" className="min-h-11 rounded-lg border border-border bg-surface px-2 text-sm">
                        <option value="">Selecione</option>
                        {(equipe ?? []).map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
                      </select>
                    </label>
                    <BotaoEnviar textoEnviando="Vinculando…" className="min-h-11 rounded-lg border border-border px-3 text-xs font-semibold text-brand">Incluir em Demandas</BotaoEnviar>
                  </form>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function SeletorRegra({
  tipoAtual,
  diaFixoAtual,
}: {
  tipoAtual?: string;
  diaFixoAtual?: number | null;
}) {
  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      <select
        name="tipo_regra"
        defaultValue={tipoAtual ?? "primeiro_dia_util"}
        className="rounded-md border border-border bg-surface px-2 py-2 text-xs outline-none focus:border-brand"
      >
        <option value="primeiro_dia_util">1º dia útil do mês</option>
        <option value="dia_fixo">Dia fixo do mês</option>
        <option value="toda_segunda">Toda segunda-feira</option>
        <option value="primeira_segunda">Primeira segunda-feira do mês</option>
      </select>
      <input
        name="dia_fixo"
        type="number"
        min={1}
        max={31}
        defaultValue={diaFixoAtual ?? undefined}
        placeholder="Dia (se fixo)"
        className="w-28 rounded-md border border-border bg-surface px-2 py-2 text-xs outline-none focus:border-brand"
      />
    </div>
  );
}
