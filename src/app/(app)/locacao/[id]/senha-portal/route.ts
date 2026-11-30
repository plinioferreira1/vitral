import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cifrarSenha, decifrarSenha, erroSenha, lerChave } from "@/lib/locacao/senha-portal";
import { contextoSenhaPortal, registrarAcessoSenha } from "@/lib/locacao/senha-portal-servidor";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEM_CACHE = { "Cache-Control": "no-store, private" };

const resposta = (corpo: Record<string, unknown>, status = 200) => NextResponse.json(corpo, { status, headers: SEM_CACHE });

/**
 * Senha do portal da administradora (cifrada). Só quem edita a Locação.
 * Cada visualização, cópia, alteração e remoção fica registrada. A senha
 * nunca vai para log nem para a página sem a pessoa pedir.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return resposta({ ok: false, erro: "Contrato inválido." }, 400);
  const ctx = await contextoSenhaPortal(id);
  if (!ctx) return resposta({ ok: false, erro: "Você não tem permissão para a senha deste portal." }, 403);
  const corpo = (await req.json().catch(() => null)) as { acao?: string; senha?: unknown } | null;
  const acao = String(corpo?.acao ?? "");

  let chave: Buffer;
  try {
    chave = lerChave(process.env.PORTAL_SENHAS_CHAVE);
  } catch {
    console.error("senha-portal: PORTAL_SENHAS_CHAVE ausente ou inválida");
    return resposta({ ok: false, erro: "Guarda de senhas não configurada. Avise o suporte." }, 500);
  }
  const admin = createAdminClient();

  try {
    if (acao === "mostrar" || acao === "copiar") {
      const { data } = await admin.from("locacao_portal_senhas").select("senha_cifrada").eq("contrato_id", id).eq("tenant_id", ctx.tenantId).maybeSingle();
      if (!data) return resposta({ ok: false, erro: "Nenhuma senha cadastrada." }, 404);
      const senha = decifrarSenha(data.senha_cifrada, id, chave);
      await registrarAcessoSenha(ctx, acao === "copiar" ? "copiou" : "visualizou");
      return resposta({ ok: true, senha });
    }

    if (acao === "salvar") {
      const senha = String(corpo?.senha ?? "");
      const invalido = erroSenha(senha);
      if (invalido) return resposta({ ok: false, erro: invalido }, 400);
      const { error } = await admin.from("locacao_portal_senhas").upsert({
        contrato_id: id,
        tenant_id: ctx.tenantId,
        senha_cifrada: cifrarSenha(senha, id, chave),
        atualizado_por: ctx.userId,
        atualizado_em: new Date().toISOString(),
      });
      if (error) return resposta({ ok: false, erro: "Não foi possível salvar a senha." }, 500);
      await registrarAcessoSenha(ctx, "alterou");
      return resposta({ ok: true });
    }

    if (acao === "remover") {
      const { error } = await admin.from("locacao_portal_senhas").delete().eq("contrato_id", id).eq("tenant_id", ctx.tenantId);
      if (error) return resposta({ ok: false, erro: "Não foi possível remover a senha." }, 500);
      await registrarAcessoSenha(ctx, "removeu");
      return resposta({ ok: true });
    }
  } catch (e) {
    console.error("senha-portal: falha", acao, e instanceof Error ? e.name : "erro");
    return resposta({ ok: false, erro: "Não foi possível concluir. Tente novamente." }, 500);
  }

  return resposta({ ok: false, erro: "Ação desconhecida." }, 400);
}
