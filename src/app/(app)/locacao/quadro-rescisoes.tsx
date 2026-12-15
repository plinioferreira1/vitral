"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, GripVertical, Plus } from "lucide-react";
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from "@/components/ui/styles";
import { COLUNAS_RESCISAO, etapaAtualRescisao, planejarMovimentoRescisao } from "@/lib/locacao-fluxos-v08";
import type { RescisoesV08, IdentificacaoContrato } from "./fluxos-v08";
import { moverRescisao } from "./[id]/rescisao-actions";

const dataBR = (data: string | null) => data ? data.split("-").reverse().join("/") : "Sem data";

export function KanbanRescisoes({ rescisoes, contratos, podeMover }: { rescisoes: RescisoesV08; contratos: IdentificacaoContrato[]; podeMover: boolean }) {
  const router = useRouter();
  const [arrastado,setArrastado] = useState<string|null>(null);
  const [sobre,setSobre] = useState<string|null>(null);
  const [pedido,setPedido] = useState<{id:string;destino:string}|null>(null);
  const [ocupado,setOcupado] = useState(false);
  const [mensagem,setMensagem] = useState("");
  const porId = new Map(contratos.map(c => [c.id,c]));
  const cards = rescisoes.map(r => ({ ...r, ...etapaAtualRescisao(r.etapas), contrato: porId.get(r.contrato_id) }));
  const colunas = COLUNAS_RESCISAO.filter(c => c.id !== "conferir" || cards.some(r => r.coluna === c.id));
  const selecionado = cards.find(r=>r.id===pedido?.id);
  const plano = selecionado && pedido ? planejarMovimentoRescisao(selecionado.etapas,pedido.destino) : null;
  const solicitar = (id:string,destino:string) => {
    if (!podeMover || ocupado || pedido) return;
    const card=cards.find(r=>r.id===id);
    if (!card || card.coluna===destino) return;
    if (!planejarMovimentoRescisao(card.etapas,destino)) {setMensagem("Para essa mudança, confira as etapas no contrato.");return;}
    setMensagem("");setPedido({id,destino});
  };
  const confirmar = async () => {
    if (!pedido || !plano || ocupado) return;
    setOcupado(true);
    const form=new FormData();
    form.set("rescisao_id",pedido.id);form.set("destino",pedido.destino);form.set("assinatura",plano.assinatura);
    try {
      const resultado=await moverRescisao(form);
      setMensagem(resultado.mensagem);setPedido(null);router.refresh();
    } catch {setMensagem("Não foi possível confirmar a movimentação. Atualize para conferir a situação.");setPedido(null);router.refresh();}
    finally {setOcupado(false);}
  };
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-base font-bold text-ink">Rescisões em andamento <span className="ml-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">{cards.length}</span></h2>
        <p className="mt-1 text-xs text-ink-muted">{podeMover ? "Arraste o cartão para mudar de etapa ou abra o contrato." : "Abra o contrato para consultar as etapas."}</p></div>
      <Link href="/locacao?aba=contratos" className={PRIMARY_BUTTON_CLASS}><Plus size={16} /> Selecionar contrato</Link>
    </div>
    {mensagem && <p role="status" className="rounded-lg border border-border bg-surface p-3 text-sm text-ink">{mensagem}</p>}
    {pedido && plano && <section aria-label="Confirmar movimentação" className="rounded-lg border border-brand/30 bg-surface p-4 shadow-sm">
      <h3 className="text-sm font-bold text-ink">Mover para {COLUNAS_RESCISAO.find(c=>c.id===pedido.destino)?.titulo}</h3>
      <p className="mt-1 text-xs text-ink-muted">Confirme somente se estas etapas devem ser {plano.status==="concluida"?"concluídas":"reabertas"}. Os itens do checklist não serão alterados.</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-ink">{plano.alterar.map(e=><li key={e.id}>{e.nome}</li>)}</ul>
      <div className="mt-3 flex justify-end gap-2"><button type="button" disabled={ocupado} onClick={()=>setPedido(null)} className="min-h-11 rounded-lg px-3 text-sm text-ink-muted hover:bg-background">Cancelar</button><button type="button" disabled={ocupado} data-aguardando-gravacao={ocupado?"true":undefined} onClick={confirmar} className={PRIMARY_BUTTON_CLASS}>{ocupado?"Salvando…":"Confirmar movimento"}</button></div>
    </section>}
    <div className="flex min-w-0 gap-3 overflow-x-auto pb-2">
      {colunas.map(c => <section key={c.id} onDragOver={e=>{if(podeMover && arrastado && c.id!=="conferir" && !pedido){e.preventDefault();e.dataTransfer.dropEffect="move";setSobre(c.id);}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setSobre(null);}} onDrop={e=>{e.preventDefault();if(arrastado)solicitar(arrastado,c.id);setArrastado(null);setSobre(null);}} className={CARD_CLASS+" min-w-[230px] flex-1 overflow-hidden border-t-[3px] "+c.classe+(sobre===c.id?" ring-2 ring-brand/50":"")}>
        <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-3 text-sm font-bold"><span>{c.titulo}</span><span>{cards.filter(r=>r.coluna===c.id).length}</span></header>
        <div className="min-h-32 space-y-2 p-2.5">
          {cards.filter(r=>r.coluna===c.id).map(r => {
            const destinos = COLUNAS_RESCISAO.filter(d=>planejarMovimentoRescisao(r.etapas,d.id));
            const habilitado=podeMover && destinos.length>0 && !ocupado && !pedido;
            return <article key={r.id} draggable={habilitado} onDragStart={e=>{if(!habilitado){e.preventDefault();return;}e.dataTransfer.setData("text/plain",r.id);e.dataTransfer.effectAllowed="move";setArrastado(r.id);}} onDragEnd={()=>{setArrastado(null);setSobre(null);}} className={CARD_CLASS+" bg-surface p-3 text-ink transition hover:border-brand/50 "+(habilitado?"cursor-grab active:cursor-grabbing":"")+(arrastado===r.id?" opacity-50":"")}>
              <Link draggable={false} href={"/locacao/"+r.contrato_id+"#rescisao-contrato"} className="block">
                <div className="flex items-start gap-2">{podeMover&&<GripVertical size={16} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden="true"/>}<p className="min-w-0 flex-1 break-words text-sm font-bold">{r.contrato?.imoveis?.endereco || r.contrato?.numero || "Contrato de locação"}</p><ArrowUpRight size={14} className="shrink-0 text-brand"/></div>
                <p className="mt-1 text-xs text-ink-muted">Locatário: {r.contrato?.locatario?.nome ?? "Não informado"}</p>
                <div className="mt-3 text-xs text-ink-muted">Aviso: {dataBR(r.data_aviso)}</div>
                <p className="mt-2 text-xs font-semibold text-brand">{r.pendente?.nome ?? "Conferir etapas do processo"}</p>
                {r.pendente?.data_prevista && <p className="mt-1 text-xs text-ink-muted">Prazo: {dataBR(r.pendente.data_prevista)}</p>}
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-emerald-600" style={{width: r.total ? (r.concluidas/r.total*100)+"%" : "0%"}} /></div>
              </Link>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-xs"><span className="text-ink-muted">{r.concluidas} de {r.total} etapas</span>{podeMover && destinos.length>0 && <select aria-label={"Mover "+(r.contrato?.numero??"rescisão")} value="" disabled={!habilitado} onChange={e=>solicitar(r.id,e.target.value)} className="min-h-11 max-w-full rounded-md bg-transparent px-1 text-xs font-semibold text-brand"><option value="" disabled>Mover para…</option>{destinos.map(d=><option key={d.id} value={d.id}>{d.titulo}</option>)}</select>}</div>
            </article>;
          })}
          {!cards.some(r=>r.coluna===c.id) && <p className="py-5 text-center text-xs text-ink-muted">{sobre===c.id?"Solte para mover":"Nenhum processo"}</p>}
        </div>
      </section>)}
    </div>
    <p className="text-xs text-ink-muted">O reanúncio pode ocorrer em paralelo. O encerramento definitivo continua no contrato.</p>
  </div>;
}
