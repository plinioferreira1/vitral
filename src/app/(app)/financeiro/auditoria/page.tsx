import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowUpRight, CheckCircle2, FileCheck2, ShieldCheck } from "lucide-react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";

export const dynamic = "force-dynamic";
export const metadata = { title: "Conferência Financeira | VITRAL" };
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (s: string | null) => s ? s.slice(0, 10).split("-").reverse().join("/") : "Sem data";

export default async function AuditoriaFinanceiroPage() {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo || !usuario.tenant_id ||
      !GESTORES.includes(usuario.nivel_acesso)) redirect("/");
  const db = await createClient();
  const [extratos, comissoes, financiamentos, extratoMaisRecente, semEmpresa] = await Promise.all([
    db.from("financeiro_extrato_linhas")
      .select("id,data,descricao,valor", { count: "exact" })
      .eq("tenant_id", usuario.tenant_id).eq("status", "pendente")
      .order("data", { ascending: false }).limit(12),
    db.from("financeiro_comissoes_previstas")
      .select("id,imovel_nome,codigo_referencia,parcela_numero,parcelas_total,valor,vencimento")
      .eq("tenant_id", usuario.tenant_id).is("lancamento_id", null)
      .order("criado_em", { ascending: false }).limit(25),
    db.from("financeiro_comissoes_financiamento")
      .select("id,processo_id,comissao_banco,contrato_gerado_em,mes_previsao")
      .eq("tenant_id", usuario.tenant_id),
    db.from("financeiro_extrato_linhas")
      .select("data").eq("tenant_id", usuario.tenant_id)
      .order("data", { ascending: false }).limit(1).maybeSingle(),
    db.from("financeiro_lancamentos")
      .select("id,descricao,tipo,status,valor,vencimento", {count:"exact"})
      .eq("tenant_id",usuario.tenant_id).is("unidade_id",null)
      .order("criado_em",{ascending:false}).limit(12)
  ]);
  const falha = [extratos, comissoes, financiamentos, extratoMaisRecente, semEmpresa].some(r => r.error);
  if (falha) return <div className="financeiro-ui space-y-5">
    <CabecalhoPagina titulo="Conferência financeira" descricao="Pendências e qualidade dos dados." />
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
      Não foi possível ler todas as fontes de conferência. Verifique permissões e conexão antes de usar estes números.
    </div>
  </div>;

  const semComissao = (financiamentos.data ?? []).filter(c => c.comissao_banco === null);
  const semDataContrato = (financiamentos.data ?? []).filter(c => !c.contrato_gerado_em);
  const itens = [
    { rotulo: "Movimentações bancárias não conciliadas", valor: extratos.count ?? 0, href: "/financeiro/extratos", acao: "Conferir extratos" },
    { rotulo: "Comissões Sacra sem lançamento vinculado", valor: comissoes.data?.length ?? 0, href: "/financeiro/contas-a-receber#comissoes-sacra", acao: "Conferir comissões" },
    { rotulo: "Financiamentos sem comissão bancária informada", valor: semComissao.length, href: "/financeiro/comissoes-financiamento", acao: "Completar rateios" },
    { rotulo: "Financiamentos sem data de geração do contrato", valor: semDataContrato.length, href: "/financeiro/comissoes-financiamento", acao: "Informar datas" },
    { rotulo: "Lançamentos sem empresa atribuída", valor: semEmpresa.count ?? 0, href: "#sem-empresa", acao: "Revisar classificação" },
  ];
  return <main className="financeiro-ui min-w-0 space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <CabecalhoPagina titulo="Conferência financeira" descricao="Pendências reais do banco de dados, sem lançar ou baixar valores automaticamente." />
      <Link href="/financeiro" className="rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-background">Voltar ao Financeiro</Link>
    </div>
    <div className="rounded-xl border border-border bg-surface p-4 text-sm text-ink-muted">
      <p className="flex items-center gap-2 font-semibold text-ink"><ShieldCheck size={16}/> Auditoria somente leitura</p>
      <p className="mt-1">Os indicadores mostram itens que exigem conferência documental. Não significam necessariamente atraso ou falta de pagamento. A situação de caixa deve ser apurada com extratos, documentos e baixas confirmadas.</p>
      <p className="mt-2">Última data presente nos extratos importados: <strong className="text-ink">{dataBR(extratoMaisRecente.data?.data ?? null)}</strong>. Importações posteriores ainda precisam ser conferidas.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {itens.map(item => <Link key={item.rotulo} href={item.href} className={`v08-card ${item.valor > 0 ? "v08-ouro" : "v08-verde"} group min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm transition hover:border-brand/50`}>
        <div className="flex items-center justify-between"><span className="text-xs font-medium text-ink-muted">{item.rotulo}</span>{item.valor > 0 ? <AlertTriangle size={17} className="shrink-0 text-amber-700"/> : <CheckCircle2 size={17} className="shrink-0 text-emerald-700"/>}</div>
        <p className="mt-3 text-3xl font-bold tabular-nums text-ink">{item.valor}</p>
        <p className="mt-3 flex items-center gap-1 text-xs font-semibold text-brand">{item.acao} <ArrowUpRight size={14}/></p>
      </Link>)}
    </div>
    <section id="sem-empresa" className="v08-card v08-ouro min-w-0 scroll-mt-6 space-y-3 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink"><AlertTriangle size={18} className="text-amber-700"/> Lançamentos sem empresa definida</h2>
        <Link href="/financeiro/lancamentos" className="text-sm font-semibold text-brand hover:underline">Ver lançamentos</Link>
      </div>
      <p className="text-sm text-ink-muted">Há registros históricos sem identificação da empresa (Sacra Netimóveis ou Sacra Cred). A classificação precisa ser confirmada individualmente, com base na documentação. Nenhum valor foi movido automaticamente.</p>
      {(semEmpresa.data?.length??0)>0?<div className="divide-y divide-border">
        {semEmpresa.data?.map(l=><div key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{l.descricao}</p>
            <p className="mt-0.5 text-xs text-ink-muted">{l.tipo==="despesa"?"Despesa":"Receita"} · {l.status} · Vencimento: {dataBR(l.vencimento)}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={"text-sm font-semibold tabular-nums "+(l.tipo==="despesa"?"text-rose-700":"text-emerald-700")}>{brl(Number(l.valor))}</span>
            <Link href={"/financeiro/lancamentos/"+l.id+"/editar"} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-brand hover:bg-background">Conferir</Link>
          </div>
        </div>)}
      </div>:<p className="text-sm text-ink-muted">Nenhum lançamento sem empresa foi encontrado.</p>}
      {(semEmpresa.count??0)>12&&<p className="text-xs text-ink-muted">Exibindo 12 registros recentes de {semEmpresa.count} que precisam de classificação.</p>}
    </section>
    <section className="v08-card v08-azul min-w-0 space-y-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink"><FileCheck2 size={18}/> Comissões Sacra para conferência</h2>
        <Link href="/financeiro/contas-a-receber#comissoes-sacra" className="text-sm font-semibold text-brand hover:underline">Ver parcelas</Link>
      </div>
      {comissoes.data?.length ? <div className="divide-y divide-border">
        {comissoes.data.map(c => <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <div><p className="font-semibold text-ink">{c.imovel_nome}</p><p className="text-xs text-ink-muted">{c.codigo_referencia} · parcela {c.parcela_numero}/{c.parcelas_total} · vencimento {dataBR(c.vencimento)}</p></div>
          <span className="font-semibold tabular-nums text-ink">{brl(Number(c.valor))}</span>
        </div>)}
      </div> : <p className="text-sm text-ink-muted">Nenhuma parcela sem vínculo foi encontrada.</p>}
    </section>
    <section className="v08-card v08-azul min-w-0 space-y-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink"><AlertTriangle size={17}/> Extratos pendentes — amostra recente</h2>
        <Link href="/financeiro/extratos" className="text-sm font-semibold text-brand hover:underline">Abrir conciliação</Link>
      </div>
      {extratos.data?.length ? <div className="divide-y divide-border">
        {extratos.data.map(e => <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
          <div className="min-w-0"><p className="truncate font-medium text-ink">{e.descricao}</p><p className="text-xs text-ink-muted">{dataBR(e.data)}</p></div>
          <span className={"shrink-0 font-semibold tabular-nums "+(Number(e.valor)<0?"text-rose-700":"text-emerald-700")}>{brl(Number(e.valor))}</span>
        </div>)}
      </div> : <p className="text-sm text-ink-muted">Nenhum movimento bancário pendente.</p>}
      {(extratos.count??0)>12 && <p className="text-xs text-ink-muted">Exibindo os 12 registros mais recentes de {extratos.count} pendências.</p>}
    </section>
  </main>;
}
