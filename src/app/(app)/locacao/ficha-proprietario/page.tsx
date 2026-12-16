import Link from "next/link";
import { ArrowRight, ClipboardList, LockKeyhole } from "lucide-react";
import { notFound } from "next/navigation";
import { BotaoCopiarLink } from "@/components/botao-copiar-link";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { createClient } from "@/lib/supabase/server";
import { GESTORES, getUsuarioAtual } from "@/lib/usuario-atual";

const URL_PUBLICA = "https://vitral.sacraimoveis.com.br/cadastro/proprietario";

export default async function FichasProprietariosPage() {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo || !usuario.tenant_id || !GESTORES.includes(usuario.nivel_acesso)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from("fichas_cadastrais_proprietarios")
    .select("id, proprietario_nome, imovel_referencia, recebido_em, documentos, modalidade:dados->>modalidade_locacao")
    .eq("tenant_id", usuario.tenant_id).eq("status", "recebida").order("recebido_em", { ascending: false });
  return <div className="mx-auto w-full min-w-0 space-y-4">
    <CabecalhoPagina destaque titulo="Fichas cadastrais" descricao="Captação e administração de locação" acao={<Link href="/locacao/operacao?aba=captacao" className="inline-flex min-h-11 items-center font-semibold text-sm text-brand">Acompanhar captações →</Link>} />
    <nav aria-label="Tipo de ficha" className="flex flex-wrap gap-2 border-b border-border">
      <Link href="/locacao/ficha-cadastral" className="rounded-t-lg px-4 py-3 text-sm font-semibold text-ink-muted hover:text-brand">Interessados</Link>
      <Link href="/locacao/ficha-proprietario" aria-current="page" className="rounded-t-lg border-b-2 border-brand bg-brand-soft px-4 py-3 text-sm font-semibold text-brand">Proprietários</Link>
    </nav>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="min-w-0"><p className="font-semibold text-ink">Link para o proprietário</p><a href={URL_PUBLICA} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-sm font-medium text-brand hover:underline">{URL_PUBLICA}</a><p className="mt-1 text-xs text-ink-muted">Envie na captação do imóvel. O proprietário informa o cadastro, os dados para repasse, anexa as contas e assina.</p></div>
      <BotaoCopiarLink texto={URL_PUBLICA} rotulo="Copiar link público" />
    </div>
    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-xs text-ink-muted"><LockKeyhole size={15} className="shrink-0 text-brand"/> Dados bancários e anexos são restritos a diretores e gerentes.</div>
    {error ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Não foi possível carregar as fichas. Atualize a página.</p> :
      <section className="overflow-hidden rounded-xl border border-border border-t-[3px] border-t-brand bg-surface shadow-sm">
        <header className="flex items-center justify-between border-b border-border px-4 py-4"><h2 className="flex items-center gap-2 font-semibold text-ink"><ClipboardList size={18} className="text-brand"/> Fichas recebidas</h2><span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">{data?.length ?? 0}</span></header>
        {!data?.length ? <div className="p-9 text-center"><p className="font-semibold text-ink">Nenhuma ficha recebida ainda</p><p className="mt-1 text-sm text-ink-muted">As fichas concluídas pelos proprietários aparecerão aqui para conferência.</p></div> :
          <div className="divide-y divide-border">{data.map(f => <Link key={f.id} href={"/locacao/ficha-proprietario/" + f.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-brand-soft/40">
            <div className="min-w-0 flex-1"><p className="break-words font-semibold text-ink">{f.proprietario_nome}</p><p className="mt-0.5 break-words text-sm text-ink-muted">{f.imovel_referencia}</p></div>
            <div className="flex items-center gap-3 text-xs text-ink-muted">{typeof f.modalidade === "string" && f.modalidade && <span className="rounded-full bg-brand-soft px-2.5 py-1 font-semibold text-brand">Locação {f.modalidade.toLowerCase()}</span>}<span>{Array.isArray(f.documentos) ? f.documentos.length : 0} anexo(s)</span><span>{f.recebido_em ? new Date(f.recebido_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : ""}</span><ArrowRight size={16} className="text-brand" /></div>
          </Link>)}</div>}
      </section>}
  </div>;
}
