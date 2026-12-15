"use client";
import { useState,useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FLUXOS, type Operacao, type TipoOperacao, dataBR, campo, moeda } from "@/lib/locacao/operacao";
import { moverOperacao } from "./actions";
const cores=["border-t-sky-600","border-t-amber-600","border-t-brand","border-t-violet-600","border-t-emerald-600","border-t-slate-400","border-t-slate-400"];
export function QuadroOperacoes({tipo,itens,editar,hoje}:{tipo:TipoOperacao;itens:Operacao[];editar:boolean;hoje:string}){
 const router=useRouter();
 const [erro,setErro]=useState("");
 const [pendente,iniciar]=useTransition();
 const [arrastado,setArrastado]=useState<Operacao|null>(null);
 const [alvo,setAlvo]=useState("");
 const mudar=(o:Operacao,destino:string)=>{
  if(!editar||pendente||destino===o.estado)return;
  setErro(""); setArrastado(null); setAlvo("");
  iniciar(async()=>{try{const r=await moverOperacao(o.id,tipo,o.estado,destino);if(!r.ok)setErro(r.erro);else router.refresh();}catch{setErro("Não foi possível movimentar. Tente novamente.");}});
 };
 return <div className="space-y-2">
  {editar&&<p className="text-xs text-ink-muted">Arraste os cartões ou use o seletor de etapa. Abra o registro para completar os dados exigidos.</p>}
  {erro&&<p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{erro}</p>}
  <div className="flex gap-3 overflow-x-auto pb-3" aria-busy={pendente}>
   {FLUXOS[tipo].etapas.map(([id,label],i)=><section key={id} onDragOver={event=>{if(editar&&arrastado){event.preventDefault();setAlvo(id);}}} onDrop={event=>{event.preventDefault();if(arrastado)mudar(arrastado,id);setAlvo("");setArrastado(null);}} className={"w-[17rem] min-w-[17rem] flex-1 rounded-xl border border-border border-t-[3px] bg-background/80 "+cores[i%cores.length]+(alvo===id?" ring-2 ring-brand":"")}>
    <header className="flex items-center justify-between gap-2 border-b border-border p-3"><h2 className="text-sm font-bold text-ink">{label}</h2><span className="rounded-full bg-surface px-2 py-1 text-xs font-semibold">{itens.filter(o=>o.estado===id).length}</span></header>
    <div className="min-h-28 space-y-2 p-2">{itens.filter(o=>o.estado===id).map(o=><div key={o.id} draggable={editar&&!pendente} onDragStart={event=>{event.dataTransfer.setData("text/plain",o.id);event.dataTransfer.effectAllowed="move";setArrastado(o);}} onDragEnd={()=>{setArrastado(null);setAlvo("");}} className="rounded-lg border border-border bg-surface p-3 shadow-sm">
      <Link href={"/locacao/operacao?aba="+tipo+"&id="+o.id} className="block break-words text-sm font-semibold text-ink hover:text-brand">{o.titulo}</Link>
      <p className="mt-1 break-words text-xs text-ink-muted">{o.imovel_ref||"Imóvel a identificar"}</p>
      {o.prioridade!=="normal"&&<span className="mt-2 inline-block rounded-full bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-800">{o.prioridade==="urgente"?"Urgente":"Alta prioridade"}</span>}
      {o.prazo&&<p className={"mt-2 text-xs font-medium "+(o.prazo<hoje&&!["concluida","concluido","resolvida","encerrado","cancelado","cancelada"].includes(o.estado)?"text-rose-700":"text-ink-muted")}>Prazo: {dataBR(o.prazo)}</p>}
      {o.responsavel&&<p className="mt-1 text-xs text-ink-muted">{o.responsavel}</p>}
      {tipo==="reajuste"&&campo(o.dados,"novo_centavos")&&<p className="mt-1 text-xs font-semibold text-emerald-700">Proposta: {moeda(Number(campo(o.dados,"novo_centavos")))}</p>}
      {tipo==="portal"&&<p className="mt-1 text-xs text-ink-muted">{campo(o.dados,"portal")} · {dataBR(o.referencia)} · Contatos: {campo(o.dados,"contatos")||"—"}</p>}
      {editar&&<select aria-label={"Etapa de "+o.titulo} disabled={pendente} value={o.estado} onChange={event=>mudar(o,event.target.value)} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-2 text-sm text-ink">{FLUXOS[tipo].etapas.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>}
    </div>)}{!itens.some(o=>o.estado===id)&&<p className="px-2 py-6 text-center text-xs text-ink-muted">Sem registros</p>}</div>
   </section>)}
  </div>
 </div>;
}
