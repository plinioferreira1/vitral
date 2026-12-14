import { opcoesBancos } from "@/lib/processos/bancos";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { NovoProcessoForm } from "./form";
import { obterFontesLead } from "@/lib/vendas/fontes-leads-server";
import type { CategoriaProcesso } from "@/lib/types";
import { VoltarLink } from "@/components/voltar-link";

export default async function NovoProcessoPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const supabase = await createClient();
  const { erro } = await searchParams;

  // Mesma busca já feita pelo layout nesta renderização — reaproveitada.
  const { user, usuario: meuUsuario } = await getUsuarioAtual();
  if (!user) redirect("/login");

  const vejoTudo = meuUsuario?.nivel_acesso === "diretor" || meuUsuario?.nivel_acesso === "gerente";

  let minhasCategorias: CategoriaProcesso[] = ["venda", "financiamento", "locacao"];
  if (!vejoTudo) {
    const { data: categoriasRaw } = await supabase
      .from("usuario_categorias")
      .select("categoria")
      .eq("usuario_id", user.id);
    minhasCategorias = (categoriasRaw ?? []).map((c) => c.categoria as CategoriaProcesso);
  }

  const [modelos, clientes, imoveis, corretores, etapasPadrao, bancos, usuariosAtivos] = await Promise.all([
    supabase.from("modelos_processo").select("id, nome, descricao, categoria").eq("ativo", true).order("nome"),
    supabase.from("clientes").select("id, nome").order("nome"),
    supabase.from("imoveis").select("id, endereco").order("endereco"),
    supabase.from("corretores").select("id, nome, usuario_id").order("nome"),
    supabase.from("etapas_padrao").select("id, nome, ordem, categoria, tipo").order("ordem", { ascending: true }),
    supabase.from("bancos").select("nome").order("nome"),
    supabase.from("usuarios").select("id, nome").eq("ativo", true).order("nome"),
  ]);

  const fontes = meuUsuario?.tenant_id ? await obterFontesLead(meuUsuario.tenant_id) : [];

  const modelosPermitidos = (modelos.data ?? []).filter((m) =>
    minhasCategorias.includes(m.categoria as CategoriaProcesso)
  );

  return (
    <div className="w-full min-w-0 space-y-4">
      <div>
        <VoltarLink href="/" label="Início" />
        <CabecalhoPagina destaque
          titulo="Novo processo"
          descricao="Escolha o modelo, preencha os dados e defina as etapas do processo. Vendas que começaram em Negociações são criadas pelo botão “Fechar venda” da negociação, sem redigitar os dados."
        />
      </div>

      {erro && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {erro}
        </p>
      )}

      {modelosPermitidos.length === 0 ? (
        <p className="rounded-md border border-border bg-surface p-5 text-sm text-ink-muted">
          Você não tem permissão pra criar processos em nenhuma categoria. Fale com um
          administrador.
        </p>
      ) : (
        <NovoProcessoForm
          modelos={modelosPermitidos}
          etapasPadrao={etapasPadrao.data ?? []}
          clientes={clientes.data ?? []}
          imoveis={imoveis.data ?? []}
          corretores={corretores.data ?? []}
          fontes={fontes}
          bancos={opcoesBancos((bancos.data ?? []).map((b) => b.nome))}
          usuarios={usuariosAtivos.data ?? []}
          usuarioAtualId={user.id}
        />
      )}
    </div>
  );
}
