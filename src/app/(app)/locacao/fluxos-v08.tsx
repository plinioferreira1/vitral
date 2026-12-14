import Link from "next/link";
import { ArrowUpRight, CalendarClock, ClipboardList, FileText, House, KeyRound, Plus, ShieldCheck } from "lucide-react";
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from "@/components/ui/styles";
import { COLUNAS_RESCISAO, etapaAtualRescisao, type EtapaRescisaoV08 } from "@/lib/locacao-fluxos-v08";
import { lerTodasPaginas } from "@/lib/financeiro/resumo-lista";
import type { createClient } from "@/lib/supabase/server";
import type { AcompanhamentoLocacao, RevisaoLocacao } from "@/lib/inicio-v08";
import type { PermissoesUsuario } from "@/lib/permissoes";

type Banco = Awaited<ReturnType<typeof createClient>>;
export async function carregarRescisoesV08(db: Banco, tenantId: string) {
  const { data: rescisoes } = await lerTodasPaginas((inicio, fim) => db.from("rescisoes_locacao")
    .select("id, contrato_id, data_aviso").eq("tenant_id", tenantId).eq("status", "em_andamento").order("data_aviso").order("id").range(inicio, fim));
  const ids = rescisoes.map(r => r.id);
  const etapas: (EtapaRescisaoV08 & { rescisao_id: string })[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await lerTodasPaginas((inicio, fim) => db.from("rescisao_etapas")
      .select("id, rescisao_id, nome, ordem, status, data_prevista").in("rescisao_id", ids.slice(i, i + 100)).order("id").range(inicio, fim));
    etapas.push(...data);
  }
  return rescisoes.map(r => ({ ...r, etapas: etapas.filter(e => e.rescisao_id === r.id) }));
}
export type RescisoesV08 = Awaited<ReturnType<typeof carregarRescisoesV08>>;
export type IdentificacaoContrato = { id: string; numero: string; imoveis: { endereco: string } | null; locatario: { nome: string } | null };
const dataBR = (data: string | null) => data ? data.split("-").reverse().join("/") : "Sem data";

export function QuadroRescisoes({ rescisoes, contratos }: { rescisoes: RescisoesV08 | null; contratos: IdentificacaoContrato[] }) {
  if (rescisoes === null) return <p className={CARD_CLASS + " p-4 text-sm text-ink-muted"}>Não foi possível carregar as rescisões. Atualize a página para tentar novamente.</p>;
  const porId = new Map(contratos.map(c => [c.id,c]));
  const cards = rescisoes.map(r => ({ ...r, ...etapaAtualRescisao(r.etapas), contrato: porId.get(r.contrato_id) }));
  const colunas = COLUNAS_RESCISAO.filter(c => c.id !== "conferir" || cards.some(r => r.coluna === c.id));
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-base font-bold text-ink">Rescisões em andamento <span className="ml-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">{cards.length}</span></h2>
        <p className="mt-1 text-xs text-ink-muted">Quadro das etapas reais dos contratos. Abra o processo para atualizar o checklist existente.</p></div>
      <Link href="/locacao?aba=contratos" className={PRIMARY_BUTTON_CLASS}><Plus size={16} /> Selecionar contrato</Link>
    </div>
    <div className="flex min-w-0 gap-3 overflow-x-auto pb-2">
      {colunas.map(c => <section key={c.id} className={CARD_CLASS+" min-w-[230px] flex-1 overflow-hidden border-t-[3px] "+c.classe}>
        <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-3 text-sm font-bold"><span>{c.titulo}</span><span>{cards.filter(r=>r.coluna===c.id).length}</span></header>
        <div className="min-h-32 space-y-2 p-2.5">
          {cards.filter(r=>r.coluna===c.id).map(r => <Link key={r.id} href={"/locacao/"+r.contrato_id+"#rescisao-contrato"} className={CARD_CLASS+" block bg-surface p-3 text-ink transition hover:border-brand/50"}>
            <p className="break-words text-sm font-bold">{r.contrato?.imoveis?.endereco || r.contrato?.numero || "Contrato de locação"}</p>
            <p className="mt-1 text-xs text-ink-muted">{r.contrato?.locatario?.nome ?? "Locatário não informado"}</p>
            <div className="mt-3 text-xs text-ink-muted">Aviso: {dataBR(r.data_aviso)}</div>
            <p className="mt-2 text-xs font-semibold text-brand">{r.pendente?.nome ?? "Conferir etapas do processo"}</p>
            {r.pendente?.data_prevista && <p className="mt-1 text-xs text-ink-muted">Prazo: {dataBR(r.pendente.data_prevista)}</p>}
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-emerald-600" style={{width: r.total ? (r.concluidas/r.total*100)+"%" : "0%"}} /></div>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="text-ink-muted">{r.concluidas} de {r.total} etapas</span><span className="font-semibold text-brand">Abrir <ArrowUpRight size={12} className="inline" /></span></div>
          </Link>)}
          {!cards.some(r=>r.coluna===c.id) && <p className="py-5 text-center text-xs text-ink-muted">Nenhum processo</p>}
        </div>
      </section>)}
    </div>
    <p className="text-xs text-ink-muted">O reanúncio pode ocorrer em paralelo; a posição do cartão indica somente a primeira etapa não concluída.</p>
  </div>;
}

export function AgendaContratualV08({ carteira, vencidos }: { carteira: AcompanhamentoLocacao | null; vencidos: RevisaoLocacao[] }) {
  const secoes = [
    { titulo: "Reajustes do mês", descricao: "Aniversários contratuais indicativos. Conferir índice, base e reajustes já efetuados.", dados: carteira?.reajustes, cor: "border-t-amber-600 text-amber-800" },
    { titulo: "Renovações nos próximos 60 dias", descricao: "Vigências que se aproximam do fim; não pressupõe decisão de renovar.", dados: carteira?.renovacoes, cor: "border-t-emerald-600 text-emerald-800" },
    { titulo: "Vigências encerradas no cadastro", descricao: "Contratos ainda ativos com data final anterior a hoje. Conferir a situação real.", dados: vencidos, cor: "border-t-rose-600 text-rose-800" },
  ];
  return <div className="space-y-3">{secoes.map(s=><section key={s.titulo} className={CARD_CLASS+" overflow-hidden border-t-[3px] "+s.cor}>
    <header className="flex items-start gap-3 border-b border-border bg-background/50 p-4"><CalendarClock size={19}/><div><h2 className="font-bold">{s.titulo} <span className="ml-1 text-xs">{s.dados?.length ?? "—"}</span></h2><p className="mt-1 text-xs text-ink-muted">{s.descricao}</p></div></header>
    {s.dados?.length ? <ul className="divide-y divide-border">{s.dados.map(r=><li key={r.id}><Link href={"/locacao/"+r.id} className="flex min-h-14 items-center gap-3 px-4 py-3 text-sm hover:bg-background"><span className="min-w-0 flex-1 break-words font-semibold text-ink">{r.titulo}</span><span className="text-xs text-ink-muted">{dataBR(r.data)}</span><ArrowUpRight size={15}/></Link></li>)}</ul> : <p className="p-4 text-sm text-ink-muted">{s.dados ? "Nenhum contrato neste recorte." : "Dados temporariamente indisponíveis."}</p>}
  </section>)}</div>;
}

export function AcessosLocacaoV08({ tipo, permissoes }: { tipo: "entrada" | "recursos"; permissoes: PermissoesUsuario | null }) {
  const itens = tipo === "entrada" ? [
    { href: "/locacao/ficha-cadastral", titulo: "Fichas e análise cadastral", desc: "Acompanhe as fichas recebidas e os documentos dos interessados.", icon: ClipboardList, cor: "border-t-sky-600" },
    ...(permissoes?.nivelComAcessoTotal ? [{ href: "/locacao/contratos", titulo: "Gerar contratos", desc: "Prepare os contratos pelos modelos já utilizados no Vitral.", icon: FileText, cor:"border-t-brand" }] : []),
    { href: "/locacao/novo", titulo: "Cadastrar contrato", desc: "Registre o contrato e acompanhe a locação na carteira.", icon: House, cor:"border-t-emerald-600" },
  ] : [
    { href: "/locacao/documentos", titulo: "Documentos da locação", desc: "Consulte e gerencie os documentos cadastrados.", icon: FileText, cor:"border-t-sky-600" },
    { href: "/locacao/caucoes", titulo: "Cauções", desc: "Controle as cauções já cadastradas nos contratos.", icon: ShieldCheck, cor:"border-t-emerald-600" },
    { href: "/locacao/multa-juros", titulo: "Multa e juros", desc: "Abra a calculadora de encargos por atraso.", icon: CalendarClock, cor:"border-t-amber-600" },
    { href: "/locacao?aba=multa", titulo: "Multa rescisória", desc: "Abra a calculadora de multa do contrato.", icon: KeyRound, cor:"border-t-brand" },
    ...(permissoes?.podeConfigurar ? [
      { href: "/locacao/emails", titulo: "E-mails da Locação", desc: "Comunique-se pelos e-mails cadastrados.", icon: FileText, cor:"border-t-brand" },
      { href: "/locacao/comunicados", titulo: "Comunicados", desc: "Gerencie os comunicados e consulte os envios.", icon: ClipboardList, cor:"border-t-sky-600" },
    ]:[]),
  ];
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{itens.map(({href,titulo,desc,icon:Icon,cor})=><Link key={href} href={href} className={CARD_CLASS+" border-t-[3px] p-4 hover:border-brand/50 "+cor}><span className="inline-flex rounded-lg bg-brand-soft p-2 text-brand"><Icon size={20}/></span><h2 className="mt-3 text-base font-bold text-ink">{titulo}</h2><p className="mt-1 text-sm text-ink-muted">{desc}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand">Abrir <ArrowUpRight size={13}/></span></Link>)}</div>;
}
