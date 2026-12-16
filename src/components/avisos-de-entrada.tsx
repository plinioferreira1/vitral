"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowRight, Bell, Calendar, CalendarClock, ChevronRight, Clock3, House, Sun, TrendingUp, Users, X, type LucideIcon } from "lucide-react";
import { carregarComplementoResumoEntrada, type ComplementoResumoEntrada } from "@/lib/resumo-entrada-actions";
import type { RevisaoLocacao } from "@/lib/inicio-v08";

export type DemandaEntrada = {id:string;titulo:string;prazo:string|null;prioridade:string};
export type AvisoEntrada = {id:string;origem?:string;etapa:string;contexto:string;prazo:string;href?:string;processoId:string;tipo:string};
const hojeBR=()=>{
 const partes=new Intl.DateTimeFormat("en-US",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const p=(tipo:string)=>partes.find(t=>t.type===tipo)?.value??"";
 return [p("year"),p("month"),p("day")].join("-");
};
const dataBR=(data:string)=>data.split("-").reverse().join("/");
const estilos={
 urgente:"bg-rose-100 text-rose-800",alta:"bg-orange-100 text-orange-800",
 normal:"bg-sky-100 text-sky-800",baixa:"bg-slate-100 text-slate-700",
};
const cores={
 rose:{borda:"border-t-rose-600",cabecalho:"bg-rose-50 text-rose-800",icone:"bg-rose-100 text-rose-700",metrica:"border-rose-200 bg-rose-50 text-rose-800"},
 gold:{borda:"border-t-gold",cabecalho:"bg-gold-soft/40 text-amber-800",icone:"bg-gold-soft text-amber-800",metrica:"border-amber-200 bg-amber-50 text-amber-800"},
 wine:{borda:"border-t-brand",cabecalho:"bg-brand-soft/45 text-brand",icone:"bg-brand-soft text-brand",metrica:"border-brand/15 bg-brand-soft/40 text-brand"},
 blue:{borda:"border-t-sky-600",cabecalho:"bg-sky-50 text-sky-800",icone:"bg-sky-100 text-sky-800",metrica:"border-sky-200 bg-sky-50 text-sky-800"},
};
type Tom=keyof typeof cores;
const atalho="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 text-xs font-semibold hover:underline";
const linha="flex min-h-12 min-w-0 items-center gap-2.5 border-t border-border px-3 py-2.5 hover:bg-background";

function Painel({tom,icone:Icone,titulo,acao,children}:{tom:Tom;icone:LucideIcon;titulo:string;acao?:ReactNode;children:ReactNode}){
 return <section className={"flex min-w-0 flex-col overflow-hidden rounded-xl border border-border border-t-[3px] bg-surface shadow-sm "+cores[tom].borda}>
  <header className={"flex min-h-12 flex-wrap items-center justify-between gap-x-2 px-3 "+cores[tom].cabecalho}>
   <h3 className="flex min-w-0 items-center gap-2 text-sm font-bold"><Icone size={17} className="shrink-0"/>{titulo}</h3>{acao}
  </header>{children}
 </section>;
}
function Metrica({tom,icone:Icone,titulo,valor,descricao,href,aoFechar}:{tom:Tom;icone:LucideIcon;titulo:string;valor:string|number;descricao:string;href?:string;aoFechar?:()=>void}){
 const classe="flex min-w-0 items-start justify-between gap-1 rounded-xl border p-2.5 sm:p-3 "+cores[tom].metrica;
 const conteudo=<><span className="min-w-0"><strong className="num block text-2xl font-bold leading-none tracking-tight sm:text-[27px]">{valor}</strong><span className="mt-1.5 block text-[11px] font-semibold text-ink sm:text-xs">{titulo}</span><span className="mt-0.5 hidden text-[11px] text-ink-muted sm:block">{descricao}</span></span><span className={"hidden size-8 shrink-0 place-items-center rounded-lg sm:grid "+cores[tom].icone}><Icone size={17}/></span></>;
 return href?<Link href={href} onClick={aoFechar} className={classe+" hover:brightness-95"}>{conteudo}</Link>:<div className={classe}>{conteudo}</div>;
}
function Vazio({children}:{children:ReactNode}){return <p className="border-t border-border px-3 py-4 text-xs text-ink-muted">{children}</p>;}
function Contratos({titulo,descricao,tom,icone:Icone,lista,fechar}:{titulo:string;descricao:string;tom:Tom;icone:LucideIcon;lista:{total:number;itens:RevisaoLocacao[]};fechar:()=>void}){
 return <details className="min-w-0">
  <summary className={linha+" cursor-pointer list-none [&::-webkit-details-marker]:hidden"}>
   <span className={"grid size-8 shrink-0 place-items-center rounded-lg "+cores[tom].icone}><Icone size={16}/></span>
   <span className="min-w-0 flex-1"><strong className="block text-xs font-semibold text-ink">{titulo}</strong><small className="block text-[11px] text-ink-muted">{descricao}</small></span>
   <strong className={"num text-xl "+(tom==="gold"?"text-amber-800":"text-brand")}>{lista.total}</strong><ChevronRight size={15} className="shrink-0 text-ink-muted"/>
  </summary>
  {lista.itens.length?lista.itens.map(c=><Link key={c.id} href={"/locacao/"+c.id} onClick={fechar} className={linha}><span className="min-w-0 flex-1 break-words text-xs">{c.titulo}</span><span className="shrink-0 text-[11px] text-ink-muted">{dataBR(c.data)}</span></Link>):<Vazio>Nenhum contrato nesta janela.</Vazio>}
  {lista.total>lista.itens.length&&<Link href="/locacao?aba=contratos" onClick={fechar} className="block border-t border-border p-3 text-xs font-semibold text-brand">Ver todos os contratos</Link>}
 </details>;
}

export function AvisosDeEntrada({usuarioId,usuarioNome="",dataFormatada,notificacoes,demandas,dadosDisponiveis=true,solicitado=false,suspenso=false,aoFechar,aoAbrirNotificacoes}:{
 usuarioId:string;usuarioNome?:string;dataFormatada?:string;notificacoes:AvisoEntrada[];demandas:DemandaEntrada[];dadosDisponiveis?:boolean;solicitado?:boolean;suspenso?:boolean;aoFechar?:()=>void;aoAbrirNotificacoes?:()=>void;
}){
 const [aberto,setAberto]=useState(false);
 const [complemento,setComplemento]=useState<ComplementoResumoEntrada|null>(null);
 const dialogRef=useRef<HTMLDialogElement>(null);
 const dia=hojeBR();
 // Continua uma vez por dia, por pessoa e neste navegador. Reabertura pelo sino.
 const chave="vitral-resumo-do-dia:"+usuarioId;
 useEffect(()=>{
  if(suspenso || solicitado)return;
  let jaViuHoje=false;
  try{jaViuHoje=localStorage.getItem(chave)===dia;}catch{jaViuHoje=false;}
  if(jaViuHoje)return;
  const t=window.setTimeout(()=>{
   setAberto(true);
   try{localStorage.setItem(chave,dia);}catch{}
  },400);
  return ()=>window.clearTimeout(t);
 },[chave,dia,suspenso,solicitado]);
 const visivel=!suspenso&&(aberto||solicitado);
 const fechar=()=>{
  dialogRef.current?.close();
  setAberto(false);
  setComplemento(null);
  aoFechar?.();
 };
 useEffect(()=>{
  if(!visivel)return;
  const dialog=dialogRef.current;
  if(dialog&&!dialog.open)dialog.showModal();
  // Bloqueia o fundo enquanto o diálogo está aberto e restaura a rolagem.
  const overflowAnterior=document.body.style.overflow;
  document.body.style.overflow="hidden";
  return ()=>{if(dialog?.open)dialog.close();document.body.style.overflow=overflowAnterior;};
 },[visivel]);
 useEffect(()=>{
  if(!visivel)return;
  let ativo=true;
  carregarComplementoResumoEntrada().then(
   dados=>{if(ativo)setComplemento(dados);},
   ()=>{if(ativo)setComplemento({agenda:null,locacao:null});},
  );
  return ()=>{ativo=false;};
 },[visivel,usuarioId,dia]);
 if(!visivel)return null;
 const vencidas=demandas.filter(d=>d.prazo&&d.prazo<dia);
 const hoje=demandas.filter(d=>d.prazo===dia);
 const ordem=(tipo:string)=>tipo==="atrasada"?0:tipo==="hoje"?1:2;
 const avisos=[...notificacoes].sort((a,b)=>ordem(a.tipo)-ordem(b.tipo));
 const totalVencidas=avisos.filter(n=>n.tipo==="atrasada").length+vencidas.length;
 const totalHoje=avisos.filter(n=>n.tipo==="hoje").length+hoje.length;
 const hora=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"America/Sao_Paulo",hour:"2-digit",hourCycle:"h23"}).format(new Date()));
 const saudacao=hora<12?"Bom dia":hora<18?"Boa tarde":"Boa noite";
 const nome=usuarioNome.trim().split(/\s+/)[0];
 const abrirSino=()=>{fechar();aoAbrirNotificacoes?.();};
 const agenda=complemento?.agenda;
 const locacao=complemento?.locacao;
 return <dialog ref={dialogRef} aria-labelledby="vitral-boasvindas" className="fixed inset-0 m-auto max-h-[calc(100dvh_-_16px)] w-[calc(100%_-_16px)] max-w-[740px] overflow-hidden rounded-2xl border border-border border-t-4 border-t-brand bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/35 backdrop:backdrop-blur-[1px] open:flex open:flex-col sm:max-h-[calc(100dvh_-_32px)] sm:w-[calc(100%_-_32px)]"
  onCancel={e=>{e.preventDefault();fechar();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)fechar();}}}>
  <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border bg-linear-to-r from-brand-soft/65 to-surface px-4 py-4 sm:px-5">
   <div className="min-w-0">
    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-brand"><Sun size={15}/> VITRAL · Resumo do dia</p>
    <h2 id="vitral-boasvindas" className="mt-1 break-words text-xl font-bold tracking-tight text-ink sm:text-2xl">{saudacao}{nome?", "+nome:""}.</h2>
    <p className="mt-1 text-xs text-ink-muted">{dataFormatada??"Seu expediente começa com as prioridades certas."}</p>
   </div>
   <button type="button" onClick={fechar} autoFocus aria-label="Fechar resumo de entrada" className="grid size-11 shrink-0 place-items-center rounded-lg border border-border bg-surface/80 text-ink-muted hover:bg-brand-soft hover:text-brand"><X size={19}/></button>
  </header>
  <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-background/35 p-3 sm:p-5">
   <div className="grid grid-cols-3 gap-2">
    <Metrica tom="rose" icone={AlertTriangle} titulo="Vencidas" valor={dadosDisponiveis?totalVencidas:"—"} descricao="Prazos e demandas"/>
    <Metrica tom="gold" icone={Clock3} titulo="Para hoje" valor={dadosDisponiveis?totalHoje:"—"} descricao="Prazos e demandas"/>
    <Metrica tom="wine" icone={Users} titulo="Demandas" valor={dadosDisponiveis?(demandas.length===10?"≥10":demandas.length):"—"} descricao="Acompanhe sua equipe" href="/demandas" aoFechar={fechar}/>
   </div>
   {!dadosDisponiveis&&<p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">Não foi possível carregar todos os avisos e demandas. Consulte o sino e a Central de demandas.</p>}
   <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
    <Painel tom="rose" icone={AlertTriangle} titulo="Prioridades do dia" acao={aoAbrirNotificacoes&&<button type="button" className={atalho} onClick={abrirSino}>Ver todas <ArrowRight size={13}/></button>}>
     {avisos.slice(0,3).map(n=>{
      const tom:Tom=n.tipo==="atrasada"?"rose":n.tipo==="hoje"?"gold":"blue";
      return <Link key={(n.origem??"")+":"+n.id} href={n.href??(n.processoId?"/processos/"+n.processoId+"#etapa-"+n.id:"/demandas")} onClick={fechar} className={linha}>
       <span className={"grid size-8 shrink-0 place-items-center rounded-lg "+cores[tom].icone}><Clock3 size={16}/></span>
       <span className="min-w-0 flex-1"><strong className="block break-words text-xs font-semibold">{n.etapa}</strong><small className="block break-words text-[11px] text-ink-muted">{n.contexto}</small><small className={"mt-0.5 block text-[11px] font-medium "+(tom==="rose"?"text-rose-700":tom==="gold"?"text-amber-800":"text-sky-800")}>{n.prazo}</small></span>
      </Link>;
     })}
     {!avisos.length&&<Vazio>{dadosDisponiveis?"Nenhum aviso pendente.":"Avisos indisponíveis."}</Vazio>}
     {avisos.length>3&&aoAbrirNotificacoes&&<button type="button" onClick={abrirSino} className="mt-auto min-h-11 border-t border-border px-3 text-left text-xs font-semibold text-brand hover:bg-background">+ {avisos.length-3} avisos no sino</button>}
    </Painel>
    <Painel tom="gold" icone={Calendar} titulo="Agenda de hoje" acao={<Link href="/calendario" onClick={fechar} className={atalho}>Ver agenda <ArrowRight size={13}/></Link>}>
     {!complemento?<Vazio>Carregando agenda…</Vazio>:!agenda?<Vazio>Não foi possível consultar a agenda.</Vazio>:<>
      {agenda.itens.map(e=><Link key={e.id} href={e.href} onClick={fechar} className={linha}><span className={"grid size-8 shrink-0 place-items-center rounded-lg "+cores.gold.icone}><CalendarClock size={16}/></span><span className="min-w-0 flex-1"><strong className="block break-words text-xs font-semibold">{e.titulo}</strong><small className="block break-words text-[11px] text-ink-muted">{e.recorrente?"Tarefa recorrente":e.responsavelNome??"Calendário interno"}</small></span></Link>)}
      {!agenda.total&&<Vazio>Nenhum compromisso pendente para hoje.</Vazio>}
      {!!agenda.total&&<p className="mt-auto border-t border-border bg-gold-soft/25 p-3 text-[11px] text-ink-muted">{agenda.total} {agenda.total===1?"compromisso pendente":"compromissos pendentes"} para hoje</p>}
     </>}
    </Painel>
   </div>
   {locacao&&<Painel tom="wine" icone={House} titulo="Acompanhamento de locação" acao={<span className="text-xs font-semibold capitalize">{new Date(dia+"T12:00:00Z").toLocaleDateString("pt-BR",{month:"long",timeZone:"America/Sao_Paulo"})}</span>}>
    {locacao.erro?<Vazio>Não foi possível consultar os contratos. <Link href="/locacao?aba=contratos" onClick={fechar} className="font-semibold text-brand underline">Abrir contratos</Link>.</Vazio>:<><div className="grid min-w-0 sm:grid-cols-2 sm:divide-x sm:divide-border">
     <Contratos titulo="Reajustes de aluguel" descricao="Neste mês e nos próximos 60 dias" tom="wine" icone={TrendingUp} lista={locacao.reajustes} fechar={fechar}/>
     <Contratos titulo="Renovações contratuais" descricao="Vencidas e próximos 60 dias" tom="gold" icone={Calendar} lista={locacao.renovacoes} fechar={fechar}/>
    </div><p className="border-t border-border px-3 py-2 text-[11px] text-ink-muted">Acompanhamento indicativo · Não aplica reajustes automaticamente.</p></>}
   </Painel>}
   {!!demandas.length&&<details className="overflow-hidden rounded-xl border border-border border-t-[3px] border-t-brand bg-surface shadow-sm">
    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 bg-brand-soft/45 px-3 text-sm font-bold text-brand [&::-webkit-details-marker]:hidden"><Users size={17}/><span className="flex-1">Minhas demandas em aberto</span><span className="text-xs">{demandas.length===10?"≥10":demandas.length}</span><ChevronRight size={16}/></summary>
    {demandas.slice(0,6).map(d=><Link href={"/demandas/"+d.id} key={d.id} onClick={fechar} className={linha}><span className="min-w-0 flex-1"><strong className="block break-words text-xs font-semibold">{d.titulo}</strong><small className={"block text-[11px] "+(d.prazo&&d.prazo<dia?"text-rose-700":d.prazo===dia?"text-amber-800":"text-ink-muted")}>{d.prazo?dataBR(d.prazo):"Sem prazo"}</small></span><span className={"shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold "+(estilos[d.prioridade as keyof typeof estilos]??estilos.normal)}>{d.prioridade}</span></Link>)}
    <Link href="/demandas" onClick={fechar} className="block border-t border-border px-3 py-3 text-xs font-semibold text-brand">Ver minhas demandas</Link>
   </details>}
  </div>
  <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-3 pb-3 pt-2 sm:px-5 sm:py-3">
   <p className="text-[11px] text-ink-muted">Exibido na primeira entrada do dia.</p>
   <div className="ml-auto flex flex-wrap items-center gap-2">
    {aoAbrirNotificacoes&&<button type="button" onClick={abrirSino} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-brand hover:bg-brand-soft"><Bell size={15}/> Ver notificações</button>}
    <button type="button" onClick={fechar} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:brightness-90">Iniciar expediente <ArrowRight size={15}/></button>
   </div>
  </footer>
 </dialog>;
}
