"use server";

import { exigirUsuario, GESTORES } from "@/lib/usuario-atual";

import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { format } from "date-fns";
import { proximaOcorrenciaLocacao, type RegraTarefa } from "@/lib/tarefas-recorrentes";
import { gerarDemandasRecorrentes } from "@/lib/demandas/recorrencias";
import { hojeISO } from "@/lib/data-br";
import { avisar, checar } from "@/lib/aviso";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

type TipoRegra = "primeiro_dia_util" | "dia_fixo" | "toda_segunda" | "primeira_segunda";

function regraTexto(tipoRegra: TipoRegra, diaFixo: number | null): string {
  switch (tipoRegra) {
    case "primeiro_dia_util":
      return "1º dia útil do mês";
    case "dia_fixo":
      return `Dia ${diaFixo ?? "?"} (ou dia útil anterior)`;
    case "toda_segunda":
      return "Toda segunda-feira";
    case "primeira_segunda":
      return "Primeira segunda-feira do mês";
    default:
      return "";
  }
}

function periodicidadeDe(tipoRegra: TipoRegra): "mensal" | "semanal" {
  return tipoRegra === "toda_segunda" ? "semanal" : "mensal";
}

export async function adicionarTarefaRecorrente(formData: FormData) {
  const supabase = await createClient();
  const sessao = await exigirUsuario(GESTORES);
  if (!sessao) return;
  const usuario = sessao.usuario;

  if (!usuario?.tenant_id) return;

  const nome = String(formData.get("nome") ?? "").trim();
  const tipoRegra = String(formData.get("tipo_regra") ?? "primeiro_dia_util") as TipoRegra;
  const diaFixoRaw = formData.get("dia_fixo");
  const diaFixo = tipoRegra === "dia_fixo" && diaFixoRaw ? Number(diaFixoRaw) : null;

  if (!nome) return;

  const { data: maxOrdem } = await supabase
    .from("tarefas_mensais")
    .select("ordem")
    .eq("tenant_id", usuario.tenant_id)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();

  await checar(supabase.from("tarefas_mensais").insert({
    tenant_id: usuario.tenant_id,
    nome,
    regra: regraTexto(tipoRegra, diaFixo),
    tipo_regra: tipoRegra,
    dia_fixo: diaFixo,
    periodicidade: periodicidadeDe(tipoRegra),
    ordem: (maxOrdem?.ordem ?? 0) + 1,
  }), "salvar");

  revalidatePath("/tarefas-recorrentes");
  revalidatePath("/locacao");
}

export async function editarTarefaRecorrente(formData: FormData) {
  if (!(await exigirUsuario(GESTORES))) return;
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const nome = String(formData.get("nome") ?? "").trim();
  const tipoRegra = String(formData.get("tipo_regra") ?? "primeiro_dia_util") as TipoRegra;
  const diaFixoRaw = formData.get("dia_fixo");
  const diaFixo = tipoRegra === "dia_fixo" && diaFixoRaw ? Number(diaFixoRaw) : null;

  if (!id || !nome) return;

  await checar(supabase
    .from("tarefas_mensais")
    .update({
      nome,
      regra: regraTexto(tipoRegra, diaFixo),
      tipo_regra: tipoRegra,
      dia_fixo: diaFixo,
      periodicidade: periodicidadeDe(tipoRegra),
    })
    .eq("id", id), "atualizar");

  revalidatePath("/tarefas-recorrentes");
  revalidatePath("/locacao");
}

export async function removerTarefaRecorrente(formData: FormData) {
  if (!(await exigirUsuario(GESTORES))) return;
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await checar(supabase.from("tarefas_mensais").delete().eq("id", id), "excluir");

  revalidatePath("/tarefas-recorrentes");
  revalidatePath("/locacao");
}

export async function vincularRotinaLocacao(formData: FormData) {
  const sessao = await exigirUsuario(GESTORES);
  if (!sessao) return;
  const db = await createClient();
  const id = String(formData.get("id") ?? "");
  const responsavel = String(formData.get("responsavel_id") ?? "");
  const { data: tarefa } = await db.from("tarefas_mensais")
    .select("id,nome,tipo_regra,dia_fixo,periodicidade").eq("id", id).eq("tenant_id", sessao.tenantId).maybeSingle();
  const { data: usuario } = await db.from("usuarios").select("id")
    .eq("id", responsavel).eq("tenant_id", sessao.tenantId).eq("ativo", true).maybeSingle();
  const ocorrencia = tarefa ? proximaOcorrenciaLocacao(tarefa as RegraTarefa, hojeISO().slice(0, 7) + "-01") : undefined;
  if (!ocorrencia || !usuario) {
    await avisar("erro", "Escolha um colaborador ativo para vincular a rotina.");
    return;
  }
  const { error } = await (db as unknown as SupabaseClient).rpc("vincular_rotina_locacao", {
    p_tarefa: id, p_responsavel: usuario.id, p_inicio: format(ocorrencia.data, "yyyy-MM-dd"),
  });
  if (error) {
    await avisar("erro", "Não foi possível vincular a rotina a Demandas.");
    return;
  }
  after(async () => {
    try {
      await gerarDemandasRecorrentes();
      revalidatePath("/demandas");
      revalidatePath("/locacao");
    } catch (error) { console.error("Rotina de Locação vinculada; o próximo agendamento fará nova tentativa.", error); }
  });
  revalidatePath("/tarefas-recorrentes");
  revalidatePath("/locacao");
  revalidatePath("/");
  await avisar("sucesso", "Rotina vinculada. As ocorrências serão distribuídas em Demandas.");
}
