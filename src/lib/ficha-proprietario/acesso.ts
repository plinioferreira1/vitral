import { GESTORES, getUsuarioAtual } from "@/lib/usuario-atual";
import { createClient } from "@/lib/supabase/server";

export async function obterFichaProprietario(id: string) {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo || !usuario.tenant_id || !GESTORES.includes(usuario.nivel_acesso)) return { autorizado: false, ficha: null } as const;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return { autorizado: true, ficha: null } as const;
  const supabase = await createClient();
  const { data } = await supabase.from("fichas_cadastrais_proprietarios").select("id, tenant_id, proprietario_nome, imovel_referencia, dados, documentos, assinatura_imagem, declaracao, recebido_em").eq("id", id).eq("tenant_id", usuario.tenant_id).eq("status", "recebida").maybeSingle();
  return { autorizado: true, ficha: data } as const;
}
