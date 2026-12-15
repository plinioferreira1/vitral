import { ContextoConfiguracao } from "@/components/contexto-configuracao";
import { VinculosCorretores } from "./vinculos-corretores";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";
import { obterSiteUrl } from "@/lib/site-url";
import { traduzirErroAuth } from "@/lib/erros-auth";
import { UsuariosAcessos } from "./usuarios-acessos";
import { createAdminClient } from "@/lib/supabase/admin";
import { comPrazo } from "@/lib/com-prazo";

/**
 * Último login de cada conta (Supabase Auth). Só a gestão chega aqui; a chave
 * administrativa fica no servidor e só a data volta para a tela. Se o Auth
 * demorar ou falhar, a tela abre sem a coluna em vez de travar.
 */
async function ultimosLogins(): Promise<Map<string, string | null> | null> {
  try {
    const admin = createAdminClient();
    const mapa = new Map<string, string | null>();
    for (let page = 1; page <= 5; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return null;
      for (const u of data.users) mapa.set(u.id, u.last_sign_in_at ?? null);
      if (data.users.length < 1000) break;
    }
    return mapa;
  } catch {
    return null;
  }
}

export const maxDuration = 60;

export default async function MembrosPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string }>;
}) {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.tenant_id) redirect("/login");
  if (!GESTORES.includes(usuario.nivel_acesso)) redirect("/");
  const supabase = await createClient();
  const [sp, membros, categorias, convites, colaboradores, corretores, siteUrl, logins] =
    await Promise.all([
      searchParams,
      supabase
        .from("usuarios")
        .select("id, nome, email, perfil, nivel_acesso, ativo")
        .eq("tenant_id", usuario.tenant_id)
        .order("nome"),
      supabase.from("usuario_categorias").select("usuario_id, categoria"),
      supabase
        .from("convites")
        .select(
          "id, email, perfil, nivel_acesso, token, criado_em, expira_em, categorias",
        )
        .eq("tenant_id", usuario.tenant_id)
        .is("usado_em", null)
        .order("criado_em", { ascending: false }),
      supabase
        .from("dp_colaboradores")
        .select("id, nome, usuario_id, gestor_id, cargo, departamento")
        .eq("tenant_id", usuario.tenant_id)
        .order("nome"),
      supabase.from("corretores").select("id,nome,usuario_id").eq("tenant_id",usuario.tenant_id).order("nome"),
      obterSiteUrl(),
      comPrazo(ultimosLogins(), 4000, null).then((r) => r.valor),
    ]);
  const erroConsulta = [membros, categorias, convites, colaboradores, corretores].some(
    (r) => r.error,
  );
  if (erroConsulta)
    return (
      <div
        role="alert"
        className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
      >
        Não foi possível carregar Usuários e Acessos. Atualize a página para
        tentar novamente.
      </div>
    );
  return (
    <>
      <ContextoConfiguracao />
      {sp.erro && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
        >
          {traduzirErroAuth(sp.erro)}
        </p>
      )}
      {sp.sucesso && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          Link de redefinição enviado para {sp.sucesso} pessoa(s).
        </p>
      )}
      <UsuariosAcessos
        corretores={corretores.data ?? []}
        meuId={user.id}
        acessosDisponiveis={logins !== null}
        membros={(membros.data ?? []).map((m) => ({
          ...m,
          ultimo_acesso: logins?.get(m.id) ?? null,
          categorias: (categorias.data ?? [])
            .filter((c) => c.usuario_id === m.id)
            .map((c) => c.categoria),
        }))}
        colaboradores={colaboradores.data ?? []}
        convites={(convites.data ?? []).map((c) => ({
          ...c,
          url: `${siteUrl}/login?convite=${c.token}`,
        }))}
        agora={new Date().toISOString()}
      />
      <VinculosCorretores tenantId={usuario.tenant_id} />
    </>
  );
}
