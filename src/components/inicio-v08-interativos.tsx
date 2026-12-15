"use client";
import { ConfirmarCiclo } from "@/components/locacao/confirmar-ciclo";


import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { AlertTriangle, CalendarClock, CalendarDays, CheckCircle2, FileText, ArrowRight, ChevronDown } from "lucide-react";
import type { DashboardIndicadorItem, DashboardIndicadoresDados } from "@/components/dashboard-indicadores";
import type { FinanceiroHome, CompromissoHome, RevisaoLocacao } from "@/lib/inicio-v08";
import { indicadoresDaPessoa, type VisaoPanorama } from "@/lib/responsabilidade";
import { CATEGORIA_LABEL, type CategoriaProcesso } from "@/lib/types";
import type { PartePanorama } from "@/lib/partes-panorama";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => d.split("-").reverse().join("/");

const TONS_CATEGORIA: Record<CategoriaProcesso, string> = {
  venda: "border-brand/20 bg-brand-soft text-brand",
  financiamento: "border-sky-200 bg-sky-50 text-sky-800",
  locacao: "border-emerald-200 bg-emerald-50 text-emerald-800",
  marketing: "border-violet-200 bg-violet-50 text-violet-800",
};

function EtiquetaCategoria({ categoria }: { categoria: CategoriaProcesso }) {
  return <span className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold leading-4 ${TONS_CATEGORIA[categoria]}`}>{CATEGORIA_LABEL[categoria]}</span>;
}

function PartesIdentificadas({ partes }: { partes: PartePanorama[] }) {
  return <span className="flex min-w-0 flex-wrap gap-x-4 gap-y-0.5 text-xs leading-4 text-ink-muted">
    {partes.map(p => <span key={p.rotulo} className="min-w-0 break-words"><span className="font-semibold text-ink">{p.rotulo}:</span> {p.nome}</span>)}
  </span>;
}


export function PanoramaV08({ indicadores: todos, usuarioId, falha }: { indicadores: DashboardIndicadoresDados; usuarioId: string; falha: boolean }) {
  // Padrão: só os processos de que a pessoa é responsável. "Toda a operação"
  // mostra todos (com o nome do responsável em cada processo).
  const [ativo,setAtivo] = useState<string | null>(null);
  const preferida = useSyncExternalStore(
    () => () => {},
    () => { try { return localStorage.getItem("vitral-panorama-visao") === "todos" ? "todos" : "meus"; } catch { return "meus"; } },
    () => "meus",
  ) as VisaoPanorama;
  const [escolhida, setVisao] = useState<VisaoPanorama | null>(null);
  const visao = escolhida ?? preferida;
  const trocarVisao = (v: VisaoPanorama) => {
    setVisao(v);
    setAtivo(null);
    try { localStorage.setItem("vitral-panorama-visao", v); } catch { /* sem armazenamento: só nesta tela */ }
  };
  const indicadores = visao === "meus" ? indicadoresDaPessoa(todos, usuarioId) : todos;
  const alertas = new Set([...indicadores.atrasados.itens, ...indicadores.venceHoje.itens, ...indicadores.venceEmBreve.itens].map(i => i.id));
  const emDia = indicadores.andamento.itens.filter(i => !alertas.has(i.id));
  const cards = [
    { key:"atrasados", ...indicadores.atrasados, icon: AlertTriangle, label:"Atrasados", desc:"Precisam de atenção", tone:"border-rose-200 bg-rose-50 text-rose-700", selected:"ring-1 ring-rose-600" },
    { key:"hoje", ...indicadores.venceHoje, icon: CalendarClock, desc:"Compromissos do dia", tone:"border-amber-200 bg-amber-50 text-amber-800", selected:"ring-1 ring-amber-600" },
    { key:"sete", ...indicadores.venceEmBreve, icon: CalendarDays, label:"Próximos 7 dias", desc:"Monitorar", tone:"border-gold/30 bg-gold-soft/35 text-amber-800", selected:"ring-1 ring-gold" },
    { key:"emdia", valor:emDia.length, itens:emDia, icon:CheckCircle2, label:"Em dia", desc:"Sem alertas em até 7 dias", descricao:"Processos sem etapa vencida ou com prazo nos próximos 7 dias.", tone:"border-emerald-200 bg-emerald-50 text-emerald-700", selected:"ring-1 ring-emerald-600" },
    { key:"andamento", ...indicadores.andamento, icon:FileText, label:"Em andamento", desc:"Carteira operacional", tone:"border-brand/15 bg-surface text-brand", selected:"ring-1 ring-brand" },
  ];

  const selecionado = cards.find(c => c.key === ativo);
  if (falha) return <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">Não foi possível carregar os indicadores. Consulte os módulos de processos.</p>;
  return <section className="min-w-0 space-y-2" aria-label="Panorama da operação">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h2 className="text-sm font-bold text-ink">{visao === "meus" ? "Meus processos" : "Panorama da operação"}</h2><span className="text-xs text-ink-muted">{visao === "meus" ? "Processos em que você é responsável. Selecione um indicador para explorar." : "Todos os processos ativos, com o responsável de cada um."}</span></div>
      <div role="group" aria-label="Quais processos mostrar" className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-xs font-semibold">
        {([["meus","Meus processos"],["todos","Toda a operação"]] as const).map(([v,rotulo]) => <button key={v} type="button" aria-pressed={visao===v} onClick={()=>trocarVisao(v)} className={`min-h-9 rounded-md px-3 ${visao===v?"bg-brand text-white":"text-ink-muted hover:text-ink"}`}>{rotulo}</button>)}
      </div>
    </div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
      {cards.map(c => <button type="button" key={c.key} aria-expanded={ativo===c.key} onClick={()=>setAtivo(ativo===c.key?null:c.key)} className={`relative min-w-0 rounded-lg border border-b-[3px] p-3 text-left shadow-sm transition hover:brightness-[.98] ${c.tone} ${ativo===c.key?c.selected:""}`}>
        <div className="flex items-center justify-between gap-1"><strong className="num text-2xl font-bold leading-none">{c.valor}</strong><span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/65"><c.icon size={17}/></span></div>
        <span className="mt-2 block text-xs font-semibold text-ink">{c.label}</span><span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">{c.desc}</span>
      </button>)}
    </div>
    {selecionado && <div className="rounded-lg border border-border border-l-[3px] border-l-brand bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{selecionado.label} · {selecionado.valor}</strong><button className="text-xs font-semibold text-brand" onClick={()=>setAtivo(null)}>Recolher</button></div><p className="mt-1 text-xs text-ink-muted">{selecionado.descricao}</p>
      <div className="mt-2 grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2">{selecionado.itens.map((i:DashboardIndicadorItem)=>
        <Link className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 hover:border-brand/40" key={i.id} href={i.href}>
          <span className="min-w-0 flex-1 space-y-1">
            <span className="flex min-w-0 flex-wrap items-start justify-between gap-x-2 gap-y-1"><strong className="min-w-0 flex-1 break-words text-xs leading-5">{i.titulo}</strong><EtiquetaCategoria categoria={i.categoria}/></span>
            {i.partes?.length ? <PartesIdentificadas partes={i.partes}/> : <small className="block break-words text-ink-muted">{i.subtitulo}</small>}
            <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-t border-border/70 pt-1">
              <small className="min-w-0 break-words text-xs font-medium text-ink-muted">{i.detalhe}</small>
              {visao==="todos"&&<small className={`min-w-0 break-words text-[11px] font-semibold ${i.responsavelId===usuarioId?"text-brand":"text-ink-muted"}`}>Resp.: {i.responsavelId===usuarioId?"você":(i.responsavelNome ?? "sem responsável")}</small>}
            </span>
          </span>
          <ArrowRight size={14} className="shrink-0 text-brand" aria-hidden="true"/>
        </Link>
      )}</div>
      {!selecionado.itens.length&&<p className="mt-2 text-xs text-ink-muted">{visao==="meus"?"Nenhum processo seu nesta situação.":"Nenhum processo nesta situação."}</p>}
    </div>}
  </section>;
}

const abas = [{id:"hoje",label:"Hoje"},{id:"vencidos",label:"Vencidos"},{id:"proximos",label:"Próximos 7 dias"}] as const;
type Aba = typeof abas[number]["id"];
export function DetalheFinanceiroV08({ financeiro }: { financeiro: FinanceiroHome }) {
  const [aba,setAba]=useState<Aba>("hoje");
  return <details className="group border-t border-border"><summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 text-xs font-semibold text-brand"><span className="text-ink-muted">{financeiro.hoje.length} compromissos hoje · {financeiro.vencidos.length} vencidos</span><span className="inline-flex items-center gap-2 rounded-md bg-brand-soft px-3 py-1.5"><span className="group-open:hidden">Mostrar lançamentos</span><span className="hidden group-open:inline">Ocultar lançamentos</span><ChevronDown size={14} className="group-open:rotate-180"/></span></summary>
      <div className="space-y-3 border-t border-border p-3"><div className="flex flex-wrap gap-2" role="group" aria-label="Período financeiro">{abas.map(a=><button type="button" key={a.id} aria-pressed={aba===a.id} className={`rounded-md px-3 py-2 text-xs font-semibold ${aba===a.id?"bg-brand text-white":"bg-background text-ink-muted"}`} onClick={()=>setAba(a.id)}>{a.label}</button>)}</div>
      <div className="max-h-80 divide-y divide-border overflow-y-auto">{financeiro[aba].map((item:CompromissoHome)=><Link key={item.id} href={`/financeiro/lancamentos/${item.id}/editar`} className="flex min-w-0 items-center gap-3 py-2.5 hover:bg-background"><span className={`grid size-8 shrink-0 place-items-center rounded-lg ${item.tipo==="receita"?"bg-emerald-50 text-emerald-700":"bg-brand-soft text-brand"}`}>{item.tipo==="receita"?"↑":"↓"}</span><span className="min-w-0 flex-1"><strong className="block break-words text-xs">{item.descricao}</strong><small className="text-ink-muted">{item.tipo==="receita"?"A receber":"A pagar"} · {dataBR(item.vencimento)}</small></span><strong className="num shrink-0 text-xs">{brl(item.saldo)}</strong><ArrowRight size={14} className="shrink-0 text-brand"/></Link>)}</div>
      {!financeiro[aba].length&&<p className="text-xs text-ink-muted">Nenhum lançamento em aberto neste período.</p>}
      </div>
    </details>;
}

export function ListaLocacaoV08({ titulo, descricao, itens, editar, renovacao=false }: { titulo:string; descricao:string; itens:RevisaoLocacao[]; editar?:boolean; renovacao?:boolean }) {
  return <details className="group flex-1 border-t border-border/70"><summary className="flex min-h-[64px] cursor-pointer list-none items-center gap-3 px-3 py-3 hover:bg-background"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${renovacao?"bg-gold-soft text-amber-800":"bg-brand-soft text-brand"}`}>{renovacao?<CalendarClock size={18}/>:<FileText size={18}/>}</span><span className="min-w-0 flex-1"><strong className="block text-sm">{titulo}</strong><small className="block text-xs text-ink-muted">{descricao}</small></span><span className={`text-right ${renovacao?"text-amber-800":"text-brand"}`}><strong className="num block text-xl leading-none">{itens.length}</strong><small className="text-[10px] text-ink-muted">A conferir</small></span><ChevronDown size={15} className="shrink-0 text-ink-muted group-open:rotate-180"/></summary><div className="max-h-64 divide-y divide-border overflow-y-auto border-t border-border bg-background px-3">{itens.map(item=><div key={item.id}><Link href={`/locacao/${item.id}`} className="flex min-w-0 items-center justify-between gap-2 py-3 text-xs hover:text-brand"><span className="min-w-0 flex-1 space-y-1"><span className="flex min-w-0 flex-wrap items-start gap-2"><strong className="min-w-0 flex-1 break-words font-semibold">{item.titulo}</strong><EtiquetaCategoria categoria="locacao"/></span>{item.partes?.length ? <PartesIdentificadas partes={item.partes}/> : null}<small className="block text-xs text-ink-muted">{dataBR(item.data)}</small></span><ArrowRight className="shrink-0" size={14} aria-hidden="true"/></Link>{editar&&<ConfirmarCiclo item={item} renovacao={renovacao}/>}</div>)}{!itens.length&&<p className="py-3 text-xs text-ink-muted">Nenhum contrato neste período.</p>}</div></details>;
}
