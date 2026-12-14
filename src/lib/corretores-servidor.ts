import type { SupabaseClient } from "@supabase/supabase-js";
import { escolhaCorretorValida } from "./corretores-comissao";
import { acharCorretorPorNome, validarNomeNovoCorretor } from "./corretores-cadastro";

export async function validarCorretores(supabase: SupabaseClient, tenantId: string, escolhas: { id: string | null; atual?: string | null }[]) {
  try {
    const { data, error } = await supabase.from("corretores").select("id, nome, usuario_id").eq("tenant_id", tenantId).order("nome");
    if (error || !data) return "Não foi possível conferir os corretores. Tente novamente.";
    if (escolhas.some(e => !escolhaCorretorValida(data, e.id, e.atual))) return "Selecione um corretor da lista atualizada.";
    return null;
  } catch {
    return "Não foi possível conferir os corretores. Tente novamente.";
  }
}

/**
 * Indicação/corretor escolhido num formulário: `id` de um cadastro existente
 * (conferido na empresa) ou `novo` — nome digitado depois de a pessoa escolher
 * "Cadastrar novo". Nome igual a um cadastro existente reaproveita esse
 * cadastro. Sem nenhum dos dois, devolve null (campo vazio).
 */
export async function resolverCorretorEscolhido(
  supabase: SupabaseClient,
  tenantId: string,
  escolha: { id: string | null; novo: string | null },
): Promise<{ id: string | null } | { erro: string }> {
  const id = escolha.id?.trim() || null;
  const novo = escolha.novo?.replace(/\s+/g, " ").trim() || null;
  if (novo) {
    const erro = validarNomeNovoCorretor(novo);
    if (erro) return { erro };
    const { data: existentes, error } = await supabase.from("corretores").select("id, nome").eq("tenant_id", tenantId);
    if (error) return { erro: "Não foi possível conferir os corretores cadastrados. Tente novamente." };
    const igual = acharCorretorPorNome((existentes ?? []) as { id: string; nome: string }[], novo);
    if (igual) return { id: igual.id };
    const { data: criado, error: erroCriar } = await supabase.from("corretores").insert({ tenant_id: tenantId, nome: novo }).select("id").single();
    if (erroCriar || !criado) return { erro: "Não foi possível cadastrar o novo corretor/indicador." };
    return { id: criado.id as string };
  }
  if (!id) return { id: null };
  // Indicação pode ser alguém de fora da equipe (parceiro, outra imobiliária):
  // basta ser um cadastro da mesma empresa.
  const { data: existe, error } = await supabase.from("corretores").select("id").eq("tenant_id", tenantId).eq("id", id).maybeSingle();
  if (error) return { erro: "Não foi possível conferir o corretor/indicador. Tente novamente." };
  return existe ? { id } : { erro: "Escolha um corretor/indicador da lista atualizada." };
}
