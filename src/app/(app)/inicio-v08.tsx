import Link from "next/link";
import { AlertTriangle, ArrowRight, Building2, Calendar, Check, FileClock, House, ListChecks, Plus, Settings, WalletCards } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BotaoEnviar } from "@/components/botao-enviar";
import { AbrirTodosPrazos } from "@/components/abrir-todos-prazos";
import { PanoramaV08, DetalheFinanceiroV08, ListaLocacaoV08 } from "@/components/inicio-v08-interativos";
import { alternarTarefaMensal } from "@/app/(app)/locacao/actions";
import { prazosUrgentes } from "@/lib/inicio-atencao";
import { somarCompromissos, type FinanceiroHome, type AcompanhamentoLocacao } from "@/lib/inicio-v08";
import type { DashboardIndicadoresDados } from "@/components/dashboard-indicadores";
import type { CardPrazo } from "@/components/kanban-processos";
import type { AvisoDebitos } from "@/lib/debitos/regras";
import type { getEventosCalendario } from "@/lib/queries";
import type { obterPrioridadesFinanceiras } from "@/lib/prioridades-inicio";
import { CATEGORIA_LABEL } from "@/lib/types";
import type { ReactNode } from "react";

type Tarefa = { tarefaId:string; nome:string; competencia:string; statusId:string|null; concluida:boolean };
type Props = {
  saudacao:string; nome:string; hoje:string; temVenda:boolean; temFinanciamento:boolean; temLocacao:boolean; podeConfigurar:boolean;
  indicadores:DashboardIndicadoresDados; quadroPrazos:CardPrazo[]; tarefas:Tarefa[]; agenda:Awaited<ReturnType<typeof getEventosCalendario>>;
  avisosDebitos:AvisoDebitos[]; financeiro:FinanceiroHome; contagensFinanceiro:Awaited<ReturnType<typeof obterPrioridadesFinanceiras>>;
  locacao:AcompanhamentoLocacao; falhas:{processos:boolean; tarefas:boolean; agenda:boolean; debitos:boolean};
};
const brl=(n:number)=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});

function Cabecalho({icon:Icon,titulo,extra,tom="brand"}:{icon:LucideIcon;titulo:string;extra?:ReactNode;tom?:"brand"|"rose"|"gold"}) {
  const cores = tom==="rose"?"bg-rose-50 text-rose-700":tom==="gold"?"bg-gold-soft/40 text-amber-800":"bg-brand-soft/45 text-brand";
  return <div className={`flex min-h-12 flex-wrap items-center justify-between gap-2 px-3 py-2.5 ${cores}`}><h2 className="flex min-w-0 items-center gap-2 text-sm font-bold"><span className="grid size-7 shrink-0 place-items-center rounded-md bg-white/70"><Icon size={17}/></span>{titulo}</h2>{extra}</div>;
}
function Card({children,tom="brand",id}:{children:ReactNode;tom?:"brand"|"rose"|"gold";id?:string}) {
  return <section id={id} className={`min-w-0 overflow-hidden rounded-xl border border-border border-t-[3px] bg-surface shadow-sm ${tom==="rose"?"border-t-rose-600":tom==="gold"?"border-t-gold":"border-t-brand"}`}>{children}</section>;
}
function Falha({children}:{children:ReactNode}){return <p role="alert" className="p-3 text-xs text-rose-700">{children}</p>}
function Vazio({children}:{children:ReactNode}){return <p className="p-4 text-xs text-ink-muted">{children}</p>}
function LinkCurto({href,children}:{href:string;children:ReactNode}){return <Link href={href} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">{children}<ArrowRight size={13}/></Link>}

export function InicioV08(p:Props) {
  const prazos=prazosUrgentes(p.quadroPrazos,3);
  const data=new Date(p.hoje+"T00:00:00");
  const pagamentos=p.financeiro.hoje.filter(i=>i.tipo==="despesa");
  const recebimentos=p.financeiro.hoje.filter(i=>i.tipo==="receita");
  const atrasos=p.financeiro.vencidos.filter(i=>i.tipo==="despesa");
  const receitasVencidas=p.financeiro.vencidos.filter(i=>i.tipo==="receita");
  const avisos=p.avisosDebitos;
  const tarefas=[...p.tarefas].sort((a,b)=>Number(a.concluida)-Number(b.concluida));
  const totalConcluidas=tarefas.filter(t=>t.concluida).length;
  const totais=[
    {label:"A pagar hoje",itens:pagamentos,tom:"bg-amber-50 border-amber-200 text-amber-800",href:"/financeiro/contas-a-pagar?referencia=hoje&status=em_aberto#lista"},
    {label:"A receber hoje",itens:recebimentos,tom:"bg-emerald-50 border-emerald-200 text-emerald-700",href:"/financeiro/contas-a-receber?referencia=hoje&status=em_aberto#lista"},
    {label:"Despesas em atraso",itens:atrasos,tom:"bg-rose-50 border-rose-200 text-rose-700",href:"/financeiro"},
  ];
  const btn="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-brand/15 bg-surface px-3 py-2 text-xs font-semibold text-brand hover:bg-brand-soft";
  return <div className="mx-auto w-full min-w-0 max-w-7xl space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0"><span className="inline-flex rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand">Início · Visão executiva</span><h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{p.saudacao}, {p.nome}.</h1><p className="text-xs text-ink-muted">Prioridades, compromissos e saúde da operação.</p></div>
      <div className="flex flex-wrap gap-2">
        {(p.temVenda||p.temFinanciamento)&&<Link href="/processos/novo" className={btn+" !border-brand !bg-brand !text-white"}><Plus size={15}/> Novo processo</Link>}
        {p.temLocacao&&!p.temVenda&&!p.temFinanciamento&&<Link href="/locacao/novo" className={btn+" !border-brand !bg-brand !text-white"}><Plus size={15}/> Novo contrato</Link>}
        {p.podeConfigurar&&<Link href="#financeiro-hoje" className={btn}>Financeiro</Link>}
        <Link href="/calendario" className={btn}>Calendário</Link>
        {p.podeConfigurar&&<Link href="/configuracoes" className={btn} aria-label="Configurações"><Settings size={15}/></Link>}
      </div>
    </header>
    {(p.temVenda||p.temFinanciamento)&&<PanoramaV08 indicadores={p.indicadores} falha={p.falhas.processos}/>}
    {p.podeConfigurar&&<Card id="financeiro-hoje">
      <Cabecalho icon={WalletCards} titulo="Financeiro de hoje" extra={<div className="flex items-center gap-3"><span className="hidden text-xs font-normal text-ink-muted sm:inline">{format(data,"dd 'de' MMMM 'de' yyyy",{locale:ptBR})}</span><LinkCurto href="/financeiro">Ver financeiro</LinkCurto></div>}/>
      {p.financeiro.error?<><Falha>Não foi possível carregar os saldos. Consulte o Financeiro para conferir os valores.</Falha>{!p.contagensFinanceiro.error&&<div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-4">{p.contagensFinanceiro.data.map(i=><Link key={i.label} href={i.href} className="rounded-lg border border-border p-3 text-xs">{i.label}<strong className="num block text-xl">{i.quantidade}</strong></Link>)}</div>}</>:<>
        <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">{totais.map((i,idx)=><Link href={i.href} key={i.label} className={`min-w-0 rounded-lg border p-2.5 ${i.tom} ${idx===2?"col-span-2 sm:col-span-1":""}`}><span className="block text-xs text-ink-muted">{i.label}</span><strong className="num block break-words text-lg font-bold">{brl(somarCompromissos(i.itens))}</strong><span className="block text-[11px] text-ink-muted">{i.itens.length} lançamento(s) em aberto</span>{idx===2&&receitasVencidas.length>0&&<span className="block text-[11px] text-ink-muted">Receitas vencidas: {brl(somarCompromissos(receitasVencidas))}</span>}</Link>)}</div>
        <DetalheFinanceiroV08 financeiro={p.financeiro}/>
      </>}
      <div className="flex justify-end border-t border-border px-3 py-1.5"><LinkCurto href="/financeiro/lancamentos/novo">Novo lançamento</LinkCurto></div>
    </Card>}
    {(p.temLocacao||p.temVenda||avisos.length>0||p.falhas.debitos)&&<div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)]">
      <Card tom="rose">
        <Cabecalho icon={AlertTriangle} titulo="Precisa de atenção" tom="rose" extra={p.temVenda?<AbrirTodosPrazos texto="Todos os prazos"/>:undefined}/>
        {p.falhas.processos&&<Falha>Não foi possível carregar os prazos.</Falha>}
        {prazos.itens.map(c=><Link key={c.id} href={`/processos/${c.id}`} className="flex min-h-[54px] min-w-0 items-center gap-3 border-t border-border px-3 py-2.5 hover:bg-background"><span className={`grid size-8 shrink-0 place-items-center rounded-lg ${c.cor==="vermelho"?"bg-rose-100 text-rose-700":"bg-amber-100 text-amber-800"}`}><FileClock size={16}/></span><span className="min-w-0 flex-1"><strong className="block break-words text-xs">{c.titulo}</strong><small className="block break-words text-ink-muted">{c.subtitulo}</small></span><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${c.cor==="vermelho"?"bg-rose-100 text-rose-700":"bg-amber-100 text-amber-800"}`}>{c.cor==="vermelho"?"VENCIDO":"EM BREVE"}</span></Link>)}
        {prazos.ocultos>0&&<div className="px-3"><AbrirTodosPrazos texto={`+ ${prazos.ocultos} prazos · Ver todos`}/></div>}
        {avisos.map(a=><Link key={a.chave} href={a.href} className="flex min-h-12 items-center gap-2 border-t border-border px-3 py-2 text-xs text-brand hover:bg-background"><span className="min-w-0 flex-1 break-words">{a.texto}</span><ArrowRight size={14}/></Link>)}
        {p.falhas.debitos&&<Falha>Não foi possível conferir o controle de débitos.</Falha>}
        {!prazos.total&&!avisos.length&&!p.falhas.processos&&!p.falhas.debitos&&<Vazio>Sem alertas de conclusão ou débitos identificados.</Vazio>}
      </Card>
      {p.temLocacao?<Card id="tarefas-do-dia">
        <Cabecalho icon={ListChecks} titulo="Tarefas do dia" extra={<span className="rounded-full bg-white/70 px-2 py-1 text-xs font-medium">{totalConcluidas} de {tarefas.length} concluídas</span>}/>
        {p.falhas.tarefas&&<Falha>Não foi possível carregar as tarefas.</Falha>}
        {!tarefas.length&&!p.falhas.tarefas&&<Vazio>Nenhuma tarefa recorrente para hoje.</Vazio>}
        {tarefas.map(t=><form key={t.tarefaId+":"+t.competencia} action={alternarTarefaMensal} className="border-t border-border">
          <input type="hidden" name="tarefa_id" value={t.tarefaId}/><input type="hidden" name="competencia" value={t.competencia}/><input type="hidden" name="concluida_atual" value={String(t.concluida)}/>{t.statusId&&<input type="hidden" name="status_id" value={t.statusId}/>}
          <BotaoEnviar aria-label={(t.concluida?"Reabrir tarefa: ":"Concluir tarefa: ")+t.nome} className="flex min-h-[54px] w-full min-w-0 items-center gap-3 bg-transparent px-3 py-2.5 text-left text-xs hover:bg-background"><span className={`grid size-[18px] shrink-0 place-items-center rounded border ${t.concluida?"border-brand bg-brand text-white":"border-border-strong bg-surface"}`}>{t.concluida&&<Check size={12}/>}</span><span className={t.concluida?"break-words text-ink-muted line-through":"break-words font-semibold text-ink"}>{t.nome}</span></BotaoEnviar>
        </form>)}
      </Card>:<Card tom="gold"><Cabecalho icon={Calendar} titulo="Agenda da semana" tom="gold" extra={<LinkCurto href="/calendario">Abrir</LinkCurto>}/><Agenda p={p}/></Card>}
      {p.temLocacao&&<>
        <Card><Cabecalho icon={House} titulo="Acompanhamento de locação" extra={<span className="text-xs capitalize text-brand">{format(data,"MMMM",{locale:ptBR})}</span>}/>
          {p.locacao.error?<Falha>Não foi possível consultar os contratos. <Link href="/locacao?aba=contratos" className="underline">Abrir contratos</Link></Falha>:<>
            <ListaLocacaoV08 titulo="Reajustes de aluguel" descricao="Aniversários anuais de contratos neste mês" itens={p.locacao.reajustes}/>
            <ListaLocacaoV08 titulo="Renovações contratuais" descricao="Contratos a vencer nos próximos 60 dias" itens={p.locacao.renovacoes} renovacao/>
            <p className="border-t border-border bg-brand-soft/20 px-3 py-2 text-[11px] text-ink-muted">Revisão mensal preventiva · Conferir condições contratuais; não aplica reajuste automaticamente.</p>
            {(p.locacao.semInicio>0||p.locacao.semFim>0)&&<p className="px-3 py-2 text-[11px] text-amber-800">{p.locacao.semInicio} sem início e {p.locacao.semFim} sem fim de vigência informado. <Link href="/locacao?aba=contratos" className="underline">Conferir cadastros</Link>.</p>}
          </>}
        </Card>
        <Card tom="gold"><Cabecalho icon={Calendar} titulo="Agenda da semana" tom="gold" extra={<LinkCurto href="/calendario">Abrir</LinkCurto>}/><Agenda p={p}/></Card>
      </>}
    </div>}
    {!p.temLocacao&&!p.temVenda&&!avisos.length&&!p.falhas.debitos&&<Card tom="gold"><Cabecalho icon={Calendar} titulo="Agenda da semana" tom="gold" extra={<LinkCurto href="/calendario">Abrir</LinkCurto>}/><Agenda p={p}/></Card>}
    <section className="min-w-0 space-y-2"><h2 className="text-sm font-bold">Atalhos de consulta</h2><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {p.temVenda&&<Link href="/vendas?aba=andamento" className={btn}><Building2 size={15}/> Processos de venda <ArrowRight size={13}/></Link>}
      {p.temFinanciamento&&<Link href="/financiamentos?aba=andamento" className={btn}>Financiamentos <ArrowRight size={13}/></Link>}
      {p.temLocacao&&<Link href="/locacao?aba=contratos" className={btn}>Contratos de locação <ArrowRight size={13}/></Link>}
    </div></section>
    {p.temVenda&&<details id="todos-prazos-finais" className="scroll-mt-4 rounded-lg border border-border bg-surface"><summary className="cursor-pointer px-3 py-3 text-sm font-semibold text-brand">Todos os prazos finais ({p.quadroPrazos.length})</summary><div className="max-h-96 divide-y divide-border overflow-y-auto border-t border-border">{p.quadroPrazos.map(c=><Link className="flex items-center gap-3 px-3 py-3 hover:bg-background" key={c.id} href={`/processos/${c.id}`}><span className="min-w-0 flex-1"><strong className="block break-words text-xs">{c.titulo}</strong><small className="block break-words text-ink-muted">{c.subtitulo}</small></span><span className="shrink-0 text-xs font-semibold">{c.cor==="vermelho"?"Vencido":c.cor==="amarelo"?"Em breve":"Acompanhar"}</span></Link>)}{!p.quadroPrazos.length&&<Vazio>Nenhum prazo cadastrado.</Vazio>}</div></details>}
  </div>;
}
function Agenda({p}:{p:Props}){
  return <>{p.falhas.agenda&&<Falha>Não foi possível carregar a agenda.</Falha>}{!p.agenda.length&&!p.falhas.agenda&&<Vazio>Nenhum compromisso nos próximos 7 dias.</Vazio>}{p.agenda.map(e=><Link key={e.id} href={e.href} className="flex min-h-[54px] min-w-0 items-center gap-3 border-t border-border px-3 py-2.5 hover:bg-background"><span className="grid size-9 shrink-0 place-content-center rounded-md bg-gold-soft text-center text-amber-800"><strong className="num text-sm leading-none">{e.data.slice(8,10)}</strong><small className="text-[9px] uppercase">{format(new Date(e.data+"T00:00:00"),"MMM",{locale:ptBR})}</small></span><span className="min-w-0 flex-1"><strong className="block break-words text-xs">{e.titulo.replaceAll("—",":")}</strong><small className="block text-ink-muted">{e.recorrente?"Tarefa recorrente":CATEGORIA_LABEL[e.categoria]}</small></span></Link>)}</>;
}
