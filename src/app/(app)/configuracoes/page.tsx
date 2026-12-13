import { notFound } from "next/navigation";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { ConfiguracoesPainel } from "@/components/configuracoes-painel";

export default async function ConfiguracoesPage() {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo || !usuario.tenant_id || !GESTORES.includes(usuario.nivel_acesso)) notFound();
  return <div className="w-full min-w-0 space-y-6">
    <CabecalhoPagina destaque titulo="Configurações" descricao="Tudo o que ajusta o Vitral para a empresa, em um só lugar. Escolha na lista ou busque pelo nome." />
    <ConfiguracoesPainel ehDiretor={usuario.nivel_acesso === "diretor"} />
  </div>;
}
