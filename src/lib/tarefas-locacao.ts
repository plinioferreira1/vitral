import { format, parseISO } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { createClient } from "@/lib/supabase/server";
import { ocorrenciasDaTarefa, type RegraTarefa } from "./tarefas-recorrentes";

export type TarefaLocacao = {
  tarefaId: string;
  nome: string;
  competencia: string;
  data: string;
  statusId: string | null;
  concluida: boolean;
};

export async function carregarTarefasLocacao(
  supabase: Awaited<ReturnType<typeof createClient>>,
  referencia: string,
  periodo: "dia" | "mes",
): Promise<TarefaLocacao[]> {
  const { data, error } = await supabase.from("tarefas_mensais")
    .select("id,nome,tipo_regra,dia_fixo,periodicidade")
    .order("ordem").order("id");
  if (error) throw error;

  const { data: vinculadas, error: erroVinculos } = await (supabase as unknown as SupabaseClient)
    .from("tarefas_mensais").select("id").not("recorrencia_demanda_id", "is", null);
  if (erroVinculos && !["42703", "PGRST204"].includes(erroVinculos.code)) throw erroVinculos;
  const vinculadasIds = new Set((vinculadas ?? []).map(t => t.id));
  const previstas = (data ?? []).filter(t => !vinculadasIds.has(t.id)).flatMap(tarefa =>
    ocorrenciasDaTarefa(tarefa as RegraTarefa, parseISO(referencia)).map(ocorrencia => ({
      tarefaId: tarefa.id, nome: tarefa.nome, competencia: ocorrencia.competencia,
      data: format(ocorrencia.data, "yyyy-MM-dd"),
    })),
  ).filter(tarefa => periodo === "mes" || tarefa.data === referencia);
  if (!previstas.length) return [];

  const { data: status, error: erroStatus } = await supabase.from("tarefas_mensais_status")
    .select("id,tarefa_id,competencia,concluida")
    .in("tarefa_id", [...new Set(previstas.map(t => t.tarefaId))])
    .in("competencia", [...new Set(previstas.map(t => t.competencia))]);
  if (erroStatus) throw erroStatus;

  const porOcorrencia = new Map((status ?? []).map(t => [t.tarefa_id + ":" + t.competencia, t]));
  return previstas.map(tarefa => {
    const registro = porOcorrencia.get(tarefa.tarefaId + ":" + tarefa.competencia);
    return { ...tarefa, statusId: registro?.id ?? null, concluida: registro?.concluida ?? false };
  }).sort((a,b) => a.data.localeCompare(b.data));
}
