"use server";

import { avisar, checar } from "@/lib/aviso";
import { revalidatePath } from "next/cache";
import { addDays, format, parseISO } from "date-fns";
import { hojeISO } from "@/lib/data-br";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { createAdminClient } from "@/lib/supabase/admin";

export async function limparTodasNotificacoes(): Promise<void> {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo) {
    await avisar("erro", "Sua sessão expirou ou seu acesso está desativado.");
    return;
  }

  try {
    const supabase = await createClient();
    const hoje = hojeISO();
    const limite = format(addDays(parseISO(hoje), 7), "yyyy-MM-dd");
    const { data: etapas, error: erroEtapas } = await supabase
      .from("etapas")
      .select("id, data_prevista, processos!inner(status)")
      .in("status", ["pendente", "em_andamento"])
      .lte("data_prevista", limite)
      .not("processos.status", "in", "(concluido,cancelado,arquivado)");

    if (erroEtapas) {
      console.error("Falha ao consultar os prazos para limpar notificações:", erroEtapas);
      await avisar("erro", "Não foi possível consultar os avisos de prazo. Tente novamente.");
      return;
    }

    const dispensadas = (etapas ?? [])
      .filter((etapa) => etapa.data_prevista)
      .map((etapa) => ({
        usuario_id: user.id,
        etapa_id: etapa.id,
        data_prevista: etapa.data_prevista!,
      }));

    // Avisos já dispensados têm a mesma chave. A tabela permite inserção,
    // não atualização pelo usuário; ignorar conflitos torna a ação repetível.
    if (dispensadas.length > 0 && !await checar(
      supabase.from("notificacoes_dispensadas").upsert(dispensadas, {
        onConflict: "usuario_id,etapa_id,data_prevista",
        ignoreDuplicates: true,
      }),
      "limpar avisos de prazo",
    )) return;

    const agora = new Date().toISOString();
    const admin = createAdminClient();
    // Férias e vendas têm escrita pelo servidor, sempre limitada ao usuário
    // da sessão; demandas e dispensas seguem usando a sessão/RLS.
    const resultados = await Promise.all([
      checar(
        supabase.from("demandas_notificacoes").update({ lida_em: agora })
          .eq("destinatario_id", user.id).is("lida_em", null),
        "confirmar avisos de demandas",
      ),
      checar(
        admin.from("vendas_lembretes").update({ lida_em: agora })
          .eq("usuario_id", user.id).is("lida_em", null),
        "confirmar lembretes de vendas",
      ),
      checar(
        admin.from("ferias_notificacoes").update({ lida_em: agora })
          .eq("usuario_id", user.id).is("lida_em", null),
        "confirmar avisos de férias",
      ),
    ]);

    if (resultados.every(Boolean)) await avisar("sucesso", "Notificações limpas.");
    else await avisar("erro", "Alguns avisos não puderam ser limpos. Tente novamente.");
  } catch (erro) {
    console.error("Falha ao limpar notificações:", erro);
    await avisar("erro", "Não foi possível limpar todos os avisos. Tente novamente.");
  } finally {
    // Atualiza o sino em qualquer página, inclusive quando parte dos avisos
    // já tiver sido confirmada antes de uma falha.
    revalidatePath("/", "layout");
  }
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
