import { AlertasCarteira } from "@/components/locacao/alertas-carteira";
import { ConfirmarCiclo } from "@/components/locacao/confirmar-ciclo";
import Link from "next/link";
import { ArrowUpRight, CalendarClock, ClipboardList, FileText, House, KeyRound, ShieldCheck } from "lucide-react";
import { CARD_CLASS } from "@/components/ui/styles";
import { type EtapaRescisaoV08 } from "@/lib/locacao-fluxos-v08";
import { lerTodasPaginas } from "@/lib/financeiro/resumo-lista";
import { createClient } from "@/lib/supabase/server";
import type { AcompanhamentoLocacao } from "@/lib/inicio-v08";
import type { PermissoesUsuario } from "@/lib/permissoes";
import { KanbanRescisoes } from "./quadro-rescisoes";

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

export async function QuadroRescisoes({ rescisoes, contratos }: { rescisoes: RescisoesV08 | null; contratos: IdentificacaoContrato[] }) {
  if (rescisoes === null) return <p className={CARD_CLASS + " p-4 text-sm text-ink-muted"}>Não foi possível carregar as rescisões. Atualize a página para tentar novamente.</p>;
  const db = await createClient();
  const [{data:categoria},{data:edita}] = await Promise.all([db.rpc("usuario_tem_categoria",{p_categoria:"locacao"}),db.rpc("usuario_pode_editar")]);
  return <KanbanRescisoes rescisoes={rescisoes} contratos={contratos} podeMover={!!categoria && !!edita}/>;
}

export function AgendaContratualV08({ carteira }: { carteira: AcompanhamentoLocacao | null }) {
  if (!carteira || carteira.error) return <p role="alert" className={CARD_CLASS+" p-4 text-sm text-ink-muted"}>Não foi possível carregar a agenda contratual. Atualize a página para tentar novamente.</p>;
  const secoes = [
    { renovacao:false, titulo: "Reajustes do mês", descricao: "Aniversários anuais a conferir. Nenhum reajuste é aplicado automaticamente.", dados: carteira.reajustes, cor: "border-t-amber-600 text-amber-800" },
    { renovacao:false, titulo: "Próximos reajustes", descricao: "Aniversários dos próximos 60 dias, depois do mês atual.", dados: carteira.proximosReajustes, cor: "border-t-sky-600 text-sky-800" },
    { renovacao:true, titulo: "Renovações nos próximos 60 dias", descricao: "Vigências que se aproximam do fim.", dados: carteira.renovacoes, cor: "border-t-emerald-600 text-emerald-800" },
    { renovacao:true, titulo: "Vigências encerradas no cadastro", descricao: "Contratos ainda ativos com data final anterior a hoje. Conferir se houve prorrogação.", dados: carteira.vencidos, cor: "border-t-rose-600 text-rose-800" },
  ];
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-3"><Link href="/locacao/operacao?aba=reajuste" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">Acompanhar reajustes →</Link><Link href="/locacao/operacao?aba=renovacao" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">Acompanhar renovações →</Link></div>
    <section className={CARD_CLASS+" overflow-hidden"}><h2 className="px-3 py-3 font-semibold">Seguros e encargos</h2><AlertasCarteira dados={carteira.alertas}/></section>
    {!!carteira.indeterminados?.length&&<details className={CARD_CLASS+" p-4"}>
      <summary className="cursor-pointer font-semibold">Prazo indeterminado ({carteira.indeterminados.length})</summary>
      <p className="my-2 text-xs text-ink-muted">O reajuste anual continua ativo. Para definir um novo vencimento, abra as condições do contrato.</p>
      {carteira.indeterminados.map(c=><Link key={c.id} href={"/locacao/"+c.id+"#dados-contrato"} className="block border-t border-border py-3 text-sm hover:text-brand">{c.titulo}</Link>)}
    </details>}
    {!!carteira.realizados?.length && <details className={CARD_CLASS+" p-4"}>
      <summary className="cursor-pointer text-sm font-semibold text-emerald-800">Reajustes confirmados nesta agenda ({carteira.realizados.length})</summary>
      {carteira.realizados.map(r=><Link key={r.id} href={"/locacao/"+r.id} className="mt-2 flex flex-wrap justify-between gap-2 border-t border-border pt-2 text-sm">
        <span>{r.titulo}</span><strong>Próximo reajuste em {dataBR(r.data)}</strong>
      </Link>)}
    </details>}
    {carteira.semDatas.length > 0 && <details id="vigencias-pendentes" className={CARD_CLASS+" overflow-hidden border-t-[3px] border-t-amber-600"} open={!carteira.reajustes.length && !carteira.renovacoes.length}>
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-amber-800">Conferir vigências: {carteira.semDatas.length} de {carteira.total} contratos ativos com datas faltando</summary>
      <p className="border-t border-border px-4 py-3 text-xs text-ink-muted">{carteira.semInicio} sem início · {carteira.semFim} sem término. A agenda não consegue calcular os prazos que dependem dessas datas. Consulte o contrato original antes de preencher.</p>
      <ul className="max-h-[32rem] divide-y divide-border overflow-y-auto">{carteira.semDatas.map(r=><li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1 basis-56"><p className="break-words text-sm font-semibold text-ink">{r.titulo}</p><p className="text-xs text-ink-muted">{r.partes?.map(p=>p.rotulo+": "+p.nome).join(" · ")}</p><p className="mt-1 text-xs font-medium text-amber-800">{[!r.inicio?"Início não informado":null,!r.fim?"Término não informado":null].filter(Boolean).join(" · ")}</p></div>
        {r.documento && <a href={r.documento} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-ink-muted hover:text-brand"><FileText size={14}/> Contrato original</a>}
        <Link href={"/locacao/"+r.id+"#dados-contrato"} className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-brand hover:underline">Preencher datas <ArrowUpRight size={14}/></Link>
      </li>)}</ul>
    </details>}
    <div className="grid gap-3 xl:grid-cols-2">{secoes.map(s=><section key={s.titulo} className={CARD_CLASS+" min-w-0 overflow-hidden border-t-[3px] "+s.cor}>
      <header className="flex items-start gap-3 border-b border-border bg-background/50 p-4"><CalendarClock size={19} className="shrink-0"/><div><h2 className="font-bold">{s.titulo} <span className="ml-1 text-xs">{s.dados.length}</span></h2><p className="mt-1 text-xs text-ink-muted">{s.descricao}</p></div></header>
      {s.dados.length ? <ul className="divide-y divide-border">{s.dados.map(r=><li key={r.id}><Link href={"/locacao/"+r.id+"#dados-contrato"} className="flex min-h-14 items-center gap-3 px-4 py-3 text-sm hover:bg-background"><div className="min-w-0 flex-1"><span className="block break-words font-semibold text-ink">{r.titulo}</span>{r.partes?.length ? <span className="block break-words text-xs text-ink-muted">{r.partes.map(p=>p.rotulo+": "+p.nome).join(" · ")}</span>:null}</div><span className="shrink-0 text-xs font-medium text-ink-muted">{dataBR(r.data)}</span><ArrowUpRight size={15} className="shrink-0"/></Link>{carteira.editar&&<div className="px-4"><ConfirmarCiclo item={r} renovacao={s.renovacao}/></div>}</li>)}</ul> : <p className="p-4 text-sm text-ink-muted">Nenhum contrato com data cadastrada neste recorte.</p>}
    </section>)}</div>
  </div>;
}

export function AcessosLocacaoV08({ tipo, permissoes }: { tipo: "entrada" | "recursos"; permissoes: PermissoesUsuario | null }) {
  const itens = tipo === "entrada" ? [
    { href: "/locacao/operacao?aba=nova_locacao", titulo: "Kanban de novas locações", desc: "Acompanhe interessados, visitas, análise, contrato e entrega de chaves.", icon: ClipboardList, cor: "border-t-brand" },
    { href: "/locacao/ficha-cadastral", titulo: "Fichas e análise cadastral", desc: "Acompanhe as fichas recebidas e os documentos dos interessados.", icon: ClipboardList, cor: "border-t-sky-600" },
    ...(permissoes?.nivelComAcessoTotal ? [{ href: "/locacao/contratos", titulo: "Gerar contratos", desc: "Contrato de locação e de prestação de serviços (CPS), preenchidos pelas fichas cadastrais.", icon: FileText, cor:"border-t-brand" }] : []),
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
  return <div className={CARD_CLASS+" divide-y divide-border overflow-hidden"}>{itens.map(({href,titulo,desc,icon:Icon,cor})=><Link key={href} href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-background"><span className={"inline-flex shrink-0 rounded-lg border-t-2 bg-brand-soft p-2 text-brand "+cor}><Icon size={19}/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">{titulo}</span><span className="mt-0.5 block text-xs text-ink-muted">{desc}</span></span><ArrowUpRight size={15} className="shrink-0 text-brand" aria-hidden="true"/></Link>)}</div>;
}
