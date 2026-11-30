import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";

export type AcaoSenhaPortal = "visualizou" | "copiou" | "alterou" | "removeu";

/**
 * Quem edita a Locação: usuário ativo, com a categoria Locação e permissão
 * de edição, olhando um contrato da própria empresa (RLS). Devolve o
 * contexto ou null.
 */
export async function contextoSenhaPortal(contratoId: string) {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.tenant_id || !usuario.ativo) return null;
  const supabase = await createClient();
  const [{ data: contrato }, { data: temLocacao }, { data: podeEditar }] = await Promise.all([
    supabase.from("contratos_locacao").select("id, tenant_id").eq("id", contratoId).eq("tenant_id", usuario.tenant_id).maybeSingle(),
    supabase.rpc("usuario_tem_categoria", { p_categoria: "locacao" }),
    supabase.rpc("usuario_pode_editar"),
  ]);
  if (!contrato || temLocacao !== true || podeEditar !== true) return null;
  return { userId: user.id, tenantId: usuario.tenant_id, contratoId: contrato.id };
}

/** Só diz se há senha e quando mudou — nunca o conteúdo. */
export async function situacaoSenhaPortal(contratoId: string): Promise<{ existe: boolean; atualizadoEm: string | null }> {
  const { data } = await createAdminClient().from("locacao_portal_senhas").select("atualizado_em").eq("contrato_id", contratoId).maybeSingle();
  return { existe: !!data, atualizadoEm: data?.atualizado_em ?? null };
}

export async function registrarAcessoSenha(ctx: { userId: string; tenantId: string; contratoId: string }, acao: AcaoSenhaPortal) {
  const { error } = await createAdminClient()
    .from("locacao_portal_senha_eventos")
    .insert({ tenant_id: ctx.tenantId, contrato_id: ctx.contratoId, usuario_id: ctx.userId, acao });
  if (error) throw new Error("Não foi possível registrar o acesso à senha.");
}
