"use server";

import { avisar } from "@/lib/aviso";
import { revalidatePath } from "next/cache";
import { addDays, format, parseISO } from "date-fns";
import { hojeISO } from "@/lib/data-br";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { marcarNotificacoesFeriasLidas } from "../ferias/actions";
import { createAdminClient } from "@/lib/supabase/admin";

export async function limparTodasNotificacoes(): Promise<void> {
  const supabase = await createClient();
  const { user } = await getUsuarioAtual();
  if (!user) return;
  await marcarNotificacoesFeriasLidas();
  // Ao limpar o sino, marcar também os avisos internos da Central de Demandas.
  // RLS garante acesso apenas aos próprios avisos.
  const { error: erroDemandas } = await supabase.from("demandas_notificacoes")
    .update({ lida_em: new Date().toISOString() })
    .eq("destinatario_id", user.id).is("lida_em", null);
  if (erroDemandas) throw new Error("Não foi possível marcar as demandas como lidas.");

  // lembretes de vendas: só leitura pelo usuário; marca como lidos com a chave do servidor, apenas os dele
  await createAdminClient().from("vendas_lembretes").update({ lida_em: new Date().toISOString() }).eq("usuario_id", user.id).is("lida_em", null);

  const hoje = hojeISO();
  const limite = format(addDays(parseISO(hoje), 7), "yyyy-MM-dd");
  const { data: etapas } = await supabase
    .from("etapas")
    .select("id, data_prevista, processos!inner(status)")
    .in("status", ["pendente", "em_andamento"])
    .lte("data_prevista", limite)
    .not("processos.status", "in", "(concluido,cancelado,arquivado)");

  if (!etapas?.length) {
    revalidatePath("/");
    return;
  }

  const dispensadas = etapas
    .filter((etapa) => etapa.data_prevista)
    .map((etapa) => ({
      usuario_id: user.id,
      etapa_id: etapa.id,
      data_prevista: etapa.data_prevista!,
    }));

  if (dispensadas.length > 0) {
    const { error } = await supabase
      .from("notificacoes_dispensadas")
      .upsert(dispensadas, { onConflict: "usuario_id,etapa_id,data_prevista" });
    if (error) throw new Error("Não foi possível limpar as notificações.");
  }

  revalidatePath("/");
}

export async function confirmarNotificacao(formData: FormData): Promise<void> {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo) return;
  const id = String(formData.get("id") ?? "");
  const origem = formData.get("origem");
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return;

  const db = await createClient();
  const agora = new Date().toISOString();
  if (origem === "etapa") {
    const dataPrevista = String(formData.get("data_prevista") ?? "");
    const limite = format(addDays(parseISO(hojeISO()), 7), "yyyy-MM-dd");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataPrevista) || dataPrevista > limite) return;
    const { data: etapa } = await db.from("etapas").select("id,processos!inner(status)")
      .eq("id", id).eq("data_prevista", dataPrevista).in("status", ["pendente", "em_andamento"])
      .not("processos.status", "in", "(concluido,cancelado,arquivado)").maybeSingle();
    if (!etapa) return;
    const { error } = await db.from("notificacoes_dispensadas").upsert(
      { usuario_id: user.id, etapa_id: id, data_prevista: dataPrevista },
      { onConflict: "usuario_id,etapa_id,data_prevista", ignoreDuplicates: true },
    );
    if (error) { await avisar("erro", "Não foi possível confirmar a notificação."); return; }
  } else if (origem === "demanda") {
    const { error } = await db.from("demandas_notificacoes").update({ lida_em: agora })
      .eq("id", id).eq("destinatario_id", user.id).is("lida_em", null);
    if (error) { await avisar("erro", "Não foi possível confirmar a notificação."); return; }
  } else if (origem === "vendas" || origem === "ferias") {
    const tabela = origem === "vendas" ? "vendas_lembretes" : "ferias_notificacoes";
    const { error } = await createAdminClient().from(tabela).update({ lida_em: agora })
      .eq("id", id).eq("usuario_id", user.id).is("lida_em", null);
    if (error) { await avisar("erro", "Não foi possível confirmar a notificação."); return; }
  } else return;

  revalidatePath("/", "layout");
}
