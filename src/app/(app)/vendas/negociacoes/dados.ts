import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { podeEditarNegociacoes } from "@/lib/negociacoes/regras";
import { redirect } from "next/navigation";

export async function acessoNegociacoes() {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.tenant_id || !usuario.ativo) redirect("/login");
  const supabase = await createClient();
  const p = await getPermissoesUsuario(supabase, user.id, usuario.nivel_acesso);
  if (!p.temVenda || p.ehCorretor || p.ehSocialMedia) redirect("/");
  return {
    supabase,
    user,
    usuario,
    tenantId: usuario.tenant_id,
    podeEditar: podeEditarNegociacoes(usuario.nivel_acesso, p.temVenda),
  };
}

export async function carregarNegociacoes(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tenantId: string,
  somenteAbertas = false,
) {
  const todas = [];
  // O limite padrão de 1.000 linhas do serviço não pode truncar os indicadores.
  for (let inicio = 0; ; inicio += 500) {
    let consulta = supabase
      .from("vendas_negociacoes")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("criado_em", { ascending: false })
      .order("id");
    if (somenteAbertas) consulta = consulta.eq("situacao", "em_andamento");
    const { data, error } = await consulta.range(inicio, inicio + 499);
    if (error)
      throw new Error(
        "Não foi possível carregar as negociações. Tente novamente.",
      );
    todas.push(...data);
    if (data.length < 500) return todas;
  }
}

export async function opcoesNegociacoes(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tenantId: string,
) {
  const [responsaveis, corretores, modelos, categorias] = await Promise.all([
    supabase
      .from("usuarios")
      .select("id,nome,nivel_acesso")
      .eq("tenant_id", tenantId)
      .eq("ativo", true)
      .order("nome"),
    supabase
      .from("corretores")
      .select("id,nome,usuario_id")
      .eq("tenant_id", tenantId)
      .not("usuario_id", "is", null)
      .order("nome"),
    supabase
      .from("modelos_processo")
      .select("id,nome")
      .eq("tenant_id", tenantId)
      .eq("categoria", "venda")
      .eq("ativo", true)
      .order("nome"),
    supabase
      .from("usuario_categorias")
      .select("usuario_id")
      .eq("categoria", "venda"),
  ]);
  if ([responsaveis, corretores, modelos, categorias].some((r) => r.error))
    throw new Error("Não foi possível carregar os cadastros de Vendas.");
  const usuariosVenda = new Set(categorias.data?.map((c) => c.usuario_id));
  // Somente cadastros profissionais vinculados a uma conta ATIVA.
  // Isto remove duplicidades e registros de teste, preservando os
  // históricos existentes no banco de dados.
  const ativos = new Set((responsaveis.data ?? []).map(u => u.id));
  const corretoresUnicos = new Map<string, { id: string; nome: string }>();
  for (const corretor of corretores.data ?? []) {
    if (!corretor.usuario_id || !ativos.has(corretor.usuario_id)) continue;
    const anterior = corretoresUnicos.get(corretor.usuario_id);
    if (!anterior || corretor.nome.length > anterior.nome.length) {
      corretoresUnicos.set(corretor.usuario_id, { id: corretor.id, nome: corretor.nome });
    }
  }
  return {
    responsaveis: (responsaveis.data ?? []).filter(
      (u) =>
        ["diretor", "gerente", "auxiliar"].includes(u.nivel_acesso) ||
        (["supervisor", "gerente_locacao"].includes(u.nivel_acesso) &&
          usuariosVenda.has(u.id)),
    ),
    corretores: [...corretoresUnicos.values()].sort((a,b) => a.nome.localeCompare(b.nome, "pt-BR")),
    modelos: modelos.data ?? [],
  };
}

/**
 * Nomes de responsáveis desativados e de corretores de cadastros anteriores
 * que aparecem nas negociações, para que o histórico e os filtros continuem
 * identificando quem é quem.
 */
export async function nomesComplementares(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tenantId: string,
  negociacoes: { responsavel_id: string; corretor_id: string | null }[],
  opcoes: Awaited<ReturnType<typeof opcoesNegociacoes>>,
) {
  const faltando = <T extends { id: string }>(ids: (string | null)[], lista: T[]) =>
    [...new Set(ids.filter((id): id is string => !!id))].filter(
      (id) => !lista.some((x) => x.id === id),
    );
  const respAusentes = faltando(negociacoes.map((n) => n.responsavel_id), opcoes.responsaveis);
  const corrAusentes = faltando(negociacoes.map((n) => n.corretor_id), opcoes.corretores);
  const [antigos, corretoresAntigos] = await Promise.all([
    respAusentes.length
      ? supabase.from("usuarios").select("id,nome").eq("tenant_id", tenantId).in("id", respAusentes)
      : Promise.resolve({ data: [] as { id: string; nome: string }[], error: null }),
    corrAusentes.length
      ? supabase.from("corretores").select("id,nome").eq("tenant_id", tenantId).in("id", corrAusentes)
      : Promise.resolve({ data: [] as { id: string; nome: string }[], error: null }),
  ]);
  if (antigos.error || corretoresAntigos.error)
    throw new Error("Não foi possível carregar os responsáveis.");
  const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");
  return {
    responsaveis: [...opcoes.responsaveis, ...(antigos.data ?? [])].sort(porNome),
    corretores: [...opcoes.corretores, ...(corretoresAntigos.data ?? [])].sort(porNome),
  };
}
