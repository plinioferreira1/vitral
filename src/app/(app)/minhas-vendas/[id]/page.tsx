import { PainelDetalheV08 } from "@/components/detalhe-v08";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obterMinhasVendas } from "../dados";
import { dataVenda, resumoVenda, STATUS_VENDA, situacaoEtapaVenda, andamento } from "@/lib/minhas-vendas";
import { ComissoesVenda } from "../comissoes";
import { hojeISO } from "@/lib/data-br";

export default async function MinhaVendaPage({ params }: { params: Promise<{ id: string }> }) {
 const { id } = await params;
 if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
 const { dados, erro } = await obterMinhasVendas(id);
 if (erro) return <p role="alert">Não foi possível carregar esta venda. Tente novamente.</p>;
 const v = dados?.vendas[0]; if (!v) notFound();
 const hoje = hojeISO();
 const r = resumoVenda(v, hoje);
 return <div className="mx-auto w-full min-w-0 space-y-4"><Link href="/minhas-vendas" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline">← Minhas vendas</Link>
  <div className="v08-card v08-marca rounded-xl border border-border bg-surface p-4 shadow-sm"><p className="text-xs text-ink-muted">{v.numero} · {STATUS_VENDA[v.status] ?? v.status}</p><h1 className="mt-1 break-words text-2xl font-bold">{v.imovel || "Imóvel ainda não informado"}</h1><p className="mt-2 text-sm text-ink-muted">Consulta do andamento. As alterações são realizadas pela equipe responsável.</p></div>
  <PainelDetalheV08 titulo="Resumo da venda" tom="azul"><dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[["Comprador",v.comprador],["Vendedor",v.vendedor],["Responsável pelo acompanhamento",v.responsavel],["Assinatura do contrato",v.assinatura_contrato ? dataVenda(v.assinatura_contrato) : null],["Prazo final do contrato",dataVenda(v.prazo_contrato)],["Etapa atual",r.atual?.nome]].map(([nome,valor]) => <div key={nome}><dt className="text-xs text-ink-muted">{nome}</dt><dd className="mt-1 break-words text-sm">{valor || "Ainda não informado"}</dd></div>)}</dl>{r.etapaVencida && <p className="mt-4 text-sm text-rose-700">Há etapa com prazo vencido.</p>}{r.contratoVencido && <p className="mt-2 text-sm text-rose-700">O prazo final contratual está vencido.</p>}</PainelDetalheV08>
  <ComissoesVenda comissoes={v.comissoes ?? []} />
  <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"><PainelDetalheV08 titulo="Etapas da venda" tom="ouro"><p className="text-sm font-medium text-ink-muted">{r.concluidas} de {r.total} concluídas</p>{!v.etapas.length ? <p className="mt-4 text-sm">As etapas ainda não foram definidas pela equipe.</p> : <ol className="mt-4 divide-y divide-border">{v.etapas.map((e) => { const situacao = situacaoEtapaVenda(e, hoje, andamento(v)); return <li key={e.id} className="py-4"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-medium">{e.nome}</h3><span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${situacao.classe}`}><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />{situacao.texto}</span></div><p className="mt-2 text-sm">Previsão: {dataVenda(e.prevista)}</p>{e.realizada && <p className="mt-1 text-sm">Realizada em {dataVenda(e.realizada)}</p>}</li>; })}</ol>}</PainelDetalheV08>
  <PainelDetalheV08 titulo="Atualizações da equipe" tom="marca"><p className="mt-1 text-sm text-ink-muted">Informações e pendências publicadas para acompanhar esta venda.</p>{!v.atualizacoes.length ? <p className="mt-4 text-sm">Ainda não há atualizações publicadas. Você já pode acompanhar as etapas acima.</p> : <ul className="mt-4 space-y-4">{v.atualizacoes.map((a) => <li key={a.id} className="rounded-lg bg-background p-4"><p className="whitespace-pre-wrap break-words text-sm">{a.mensagem}</p><p className="mt-2 text-xs text-ink-muted">{a.autor || "Equipe"} · {new Date(a.criado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p></li>)}</ul>}</PainelDetalheV08></div>
 </div>;
}
