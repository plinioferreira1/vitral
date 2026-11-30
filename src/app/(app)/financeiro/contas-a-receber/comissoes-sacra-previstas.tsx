import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BotaoEnviar } from "@/components/botao-enviar";
import { publicarComissaoSacra, vincularComissaoSacraRecebida } from "./comissoes-actions";

const moeda = (v:number) => Number(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const dataBR = (d:string) => d.split("-").reverse().join("/");
type Situacao = "recebida"|"parcial"|"pendente"|"conferencia";
const nomes:Record<Situacao,string>={recebida:"Recebida",parcial:"Parcial",pendente:"A receber",conferencia:"Em conferência"};
const cores:Record<Situacao,string>={
  recebida:"border-emerald-200 bg-emerald-50 text-emerald-800",
  parcial:"border-sky-200 bg-sky-50 text-sky-800",
  pendente:"border-amber-200 bg-amber-50 text-amber-900",
  conferencia:"border-border bg-background text-ink-muted"
};

export async function ComissoesSacraPrevistas() {
  const supabase=await createClient();
  const {data,error}=await supabase.from("financeiro_comissoes_previstas")
    .select("id,codigo_referencia,imovel_nome,parcela_numero,parcelas_total,valor,competencia,condicao_pagamento,documento_url,observacoes,vencimento,lancamento_id,processo_id")
    .order("competencia",{ascending:false}).order("imovel_nome").order("parcela_numero");
  if(error||!data?.length) return null;

  const ids=data.flatMap(p=>p.lancamento_id?[p.lancamento_id]:[]);
  const [{data:lancamentos},{data:baixas},{data:creditos}]=await Promise.all([
    ids.length?supabase.from("financeiro_lancamentos").select("id,status,valor,vencimento").in("id",ids):Promise.resolve({data:[] as {id:string;status:string;valor:number;vencimento:string}[]}),
    ids.length?supabase.from("financeiro_baixas").select("lancamento_id,valor,data").in("lancamento_id",ids):Promise.resolve({data:[] as {lancamento_id:string;valor:number;data:string}[]}),
    supabase.from("financeiro_lancamentos").select("id,descricao,valor,vencimento").eq("tipo","receita").eq("status","pago").gte("vencimento","2026-08-26").lte("vencimento","2026-11-30")
  ]);
  const lancamentosPorId=new Map((lancamentos??[]).map(l=>[l.id,l]));
  const baixasPorId=new Map<string,{valor:number;data:string|null}>();
  for(const b of baixas??[]) {
    const ant=baixasPorId.get(b.lancamento_id)??{valor:0,data:null};
    baixasPorId.set(b.lancamento_id,{valor:ant.valor+Number(b.valor),data:!ant.data||b.data>ant.data?b.data:ant.data});
  }
  const creditosPorValor=new Map<number,{id:string;descricao:string;valor:number;vencimento:string}[]>();
  for(const c of creditos??[]) {
    const k=Math.round(Number(c.valor)*100);
    creditosPorValor.set(k,[...(creditosPorValor.get(k)??[]),c]);
  }
  const linhas=data.map(p=>{
    const total=Number(p.valor);
    const recebido=p.lancamento_id?(baixasPorId.get(p.lancamento_id)?.valor??0):0;
    const situacao:Situacao=recebido>=total-.005?"recebida":recebido>0?"parcial":p.lancamento_id?"pendente":"conferencia";
    return {...p,total,recebido,situacao,ultimaBaixa:p.lancamento_id?baixasPorId.get(p.lancamento_id)?.data:null,
      vencimentoLancamento:p.lancamento_id?lancamentosPorId.get(p.lancamento_id)?.vencimento:null};
  });
  const total=linhas.reduce((s,p)=>s+p.total,0);
  const recebido=linhas.reduce((s,p)=>s+p.recebido,0);
  // Cada parcela pertence a uma única seção, independentemente das demais parcelas da venda.
  // "Parcial" permanece em A receber até receber o saldo remanescente.
  const aReceber=linhas.filter(p=>p.situacao==="pendente"||p.situacao==="parcial");
  const recebidas=linhas.filter(p=>p.situacao==="recebida");
  const emConferencia=linhas.filter(p=>p.situacao==="conferencia");
  const totalReceber=aReceber.reduce((s,p)=>s+p.total-p.recebido,0);
  const totalConferencia=emConferencia.reduce((s,p)=>s+p.total,0);
  const qtVendas=new Set(linhas.map(p=>p.codigo_referencia)).size;
  function agrupar(parcelas:typeof linhas){
    const grupos=new Map<string,typeof linhas>();
    for(const p of parcelas) grupos.set(p.codigo_referencia,[...(grupos.get(p.codigo_referencia)??[]),p]);
    return [...grupos.entries()].map(([codigo,parcelas])=>({
      codigo,parcelas,
      faltante:parcelas.reduce((s,p)=>s+p.total-p.recebido,0),
      recebidoGrupo:parcelas.reduce((s,p)=>s+p.recebido,0),
      situacao:parcelas.every(p=>p.situacao==="recebida")?"recebida" as Situacao:
        parcelas.some(p=>p.situacao==="parcial")?"parcial" as Situacao:parcelas[0].situacao
    }));
  }
  const gruposReceber=agrupar(aReceber);
  const gruposRecebidas=agrupar(recebidas);
  const gruposConferencia=agrupar(emConferencia);
  const corCartao="rounded-xl border border-border/80 bg-background p-3.5 sm:p-4";
  const pct=total>0?Math.round(1000*recebido/total)/10:0;

  function renderGrupo(g:ReturnType<typeof agrupar>[number]) {
    return <details key={g.codigo} className="group overflow-hidden rounded-xl border border-border/80 bg-background">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 hover:bg-surface sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{g.parcelas[0].imovel_nome}</p>
          <p className="mt-1 text-xs text-ink-muted">SAN {g.codigo} · {g.parcelas.length} {g.parcelas.length===1?"parcela":"parcelas"}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right"><p className="text-sm font-bold tabular-nums text-ink">{moeda(g.parcelas.reduce((s,p)=>s+p.total,0))}</p>
            <p className="mt-0.5 text-xs tabular-nums text-ink-muted">{g.situacao==="recebida"?"Baixado: "+moeda(g.recebidoGrupo):g.situacao==="conferencia"?"A conferir: "+moeda(g.faltante):"Saldo: "+moeda(g.faltante)}</p></div>
          <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${cores[g.situacao]}`}>{nomes[g.situacao]}</span>
          <span aria-hidden="true" className="text-ink-muted transition-transform group-open:rotate-180">⌄</span>
        </div>
      </summary>
      <div className="divide-y divide-border border-t border-border">
        {g.parcelas.map(p=><div key={p.id} className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-sm font-semibold text-ink">Parcela {p.parcela_numero}/{p.parcelas_total} · {moeda(p.total)}</p>
              <p className="mt-1 text-xs text-ink-muted">{p.recebido>0?"Recebido "+moeda(p.recebido)+(p.ultimaBaixa?" em "+dataBR(p.ultimaBaixa):""):p.situacao==="conferencia"?"Aguardando lançamento": "Ainda sem baixa registrada"}</p></div>
            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${cores[p.situacao]}`}>{nomes[p.situacao]}</span>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">{p.condicao_pagamento}</p>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <a href={p.documento_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">Contrato no Drive</a>
            {p.processo_id&&<Link href={`/processos/${p.processo_id}`} className="font-semibold text-brand hover:underline">Ver venda</Link>}
            {p.lancamento_id&&<Link href={`/financeiro/lancamentos/${p.lancamento_id}/baixar?return_to=%2Ffinanceiro%2Flancamentos%3Ftipo%3Dreceita%23comissoes-sacra`} className="font-semibold text-brand hover:underline">{p.situacao==="recebida"?"Ver recebimento":"Abrir lançamento / dar baixa"}</Link>}
          </div>
          {p.observacoes&&<details className="rounded-lg border border-border/70 px-3 py-2"><summary className="cursor-pointer text-xs font-semibold text-ink-muted">Observações e conciliação</summary><p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-ink-muted">{p.observacoes}</p></details>}
          {!p.lancamento_id&&<form action={publicarComissaoSacra} className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-3">
            <input type="hidden" name="comissao_id" value={p.id}/>
            <label className="text-xs font-semibold text-ink-muted">Vencimento confirmado<input type="date" name="vencimento" required className="mt-1 block min-h-10 rounded-lg border border-border bg-background px-3 text-sm text-ink"/></label>
            <BotaoEnviar className="min-h-10 rounded-lg bg-brand px-4 text-xs font-semibold text-white" textoEnviando="Lançando…">Registrar para baixa</BotaoEnviar>
          </form>}
          {!p.lancamento_id&&(creditosPorValor.get(Math.round(p.total*100))??[]).filter(c=>!ids.includes(c.id)).map(c=><form key={c.id} action={vincularComissaoSacraRecebida} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p><strong>Possível correspondência:</strong> {c.descricao} · {moeda(Number(c.valor))} em {dataBR(c.vencimento)}. Valor igual não prova que seja esta comissão.</p>
            <input type="hidden" name="comissao_id" value={p.id}/><input type="hidden" name="lancamento_id" value={c.id}/>
            <label className="mt-2 flex gap-2"><input type="checkbox" name="confirmo_identidade" value="sim" required/>Confirmei pagador e comprovante: é exatamente esta parcela.</label>
            <BotaoEnviar className="mt-2 min-h-9 rounded-lg border border-amber-700 px-3 font-semibold text-amber-900" textoEnviando="Vinculando…">Vincular crédito existente</BotaoEnviar>
          </form>)}
        </div>)}
      </div>
    </details>;
  }
  return <section id="comissoes-sacra" className="space-y-5 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-[11px] font-bold uppercase tracking-widest text-brand">Financeiro · Recebimentos</p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-ink sm:text-2xl">Comissões da Sacra</h2>
        <p className="mt-1 text-sm text-ink-muted">Veja rapidamente o que entrou, o que falta e os valores em conferência.</p></div>
      <span className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-ink-muted">{qtVendas} vendas · {linhas.length} parcelas</span>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className={corCartao}><p className="text-xs text-ink-muted">Total previsto</p><p className="mt-2 break-words text-lg font-bold tabular-nums text-ink sm:text-xl">{moeda(total)}</p></div>
      <div className={corCartao}><p className="text-xs text-ink-muted">Já recebido</p><p className="mt-2 break-words text-lg font-bold tabular-nums text-emerald-700 sm:text-xl">{moeda(recebido)}</p><p className="mt-1 text-[11px] text-ink-muted">{linhas.filter(p=>p.situacao==="recebida").length} parcelas quitadas</p></div>
      <div className={corCartao}><p className="text-xs text-ink-muted">A receber (lançado)</p><p className="mt-2 break-words text-lg font-bold tabular-nums text-ink sm:text-xl">{moeda(totalReceber)}</p></div>
      <div className={corCartao}><p className="text-xs text-ink-muted">Aguardando conferência</p><p className="mt-2 break-words text-lg font-bold tabular-nums text-amber-800 sm:text-xl">{emConferencia.length} parcelas · {moeda(totalConferencia)}</p><p className="mt-1 text-[11px] text-ink-muted">Sem lançamento financeiro</p></div>
    </div>
    <div className="rounded-xl border border-border bg-background p-4">
      <div className="mb-2 flex justify-between text-xs font-semibold text-ink"><span>Recebimento da carteira</span><span className="tabular-nums">{pct.toFixed(1).replace(".",",")}%</span></div>
      <div className="h-2.5 overflow-hidden rounded-full bg-border/60"><div className="h-full rounded-full bg-emerald-600" style={{width:`${pct}%`}} /></div>
    </div>

    <nav aria-label="Ir para situação das parcelas" className="flex flex-wrap gap-2 text-xs font-semibold">
      <a href="#comissoes-pendentes" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900 hover:bg-amber-100">A receber ({aReceber.length})</a>
      <a href="#comissoes-conferencia" className="rounded-lg border border-border px-3 py-2 text-ink hover:bg-background">Em conferência ({emConferencia.length})</a>
      <a href="#comissoes-recebidas" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800 hover:bg-emerald-100">Já baixadas ({recebidas.length})</a>
      <a href="#minhas-comissoes" className="rounded-lg border border-brand/30 bg-brand-soft px-3 py-2 text-brand">Minhas comissões</a>
    </nav>
    <section id="comissoes-pendentes" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/30 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="text-base font-bold text-ink">A receber</h3><p className="text-xs text-ink-muted">Somente parcelas lançadas que ainda têm saldo pendente</p></div>
        <div className="text-right"><p className="text-lg font-bold tabular-nums text-amber-900">{moeda(totalReceber)}</p><p className="text-xs text-ink-muted">{aReceber.length} parcelas</p></div>
      </div>
      {gruposReceber.map(renderGrupo)}
      {aReceber.length===0&&<p className="rounded-lg border border-border bg-surface p-4 text-sm text-ink-muted">Nenhuma parcela em aberto.</p>}
    </section>
    <section id="comissoes-conferencia" className="space-y-3 rounded-xl border border-border bg-background/50 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="text-base font-bold text-ink">Em conferência</h3><p className="text-xs text-ink-muted">Previstas, mas ainda sem lançamento ou data confirmada</p></div>
        <div className="text-right"><p className="text-lg font-bold tabular-nums text-ink">{moeda(totalConferencia)}</p><p className="text-xs text-ink-muted">{emConferencia.length} parcelas</p></div>
      </div>
      {gruposConferencia.map(renderGrupo)}
      {emConferencia.length===0&&<p className="rounded-lg border border-border bg-surface p-4 text-sm text-ink-muted">Nenhuma comissão aguardando conferência.</p>}
    </section>
    <section id="comissoes-recebidas" className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/30 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="text-base font-bold text-ink">Já recebidas e baixadas</h3><p className="text-xs text-ink-muted">Apenas parcelas com baixa integral registrada, incluindo a data</p></div>
        <div className="text-right"><p className="text-lg font-bold tabular-nums text-emerald-800">{moeda(recebidas.reduce((s,p)=>s+p.recebido,0))}</p><p className="text-xs text-ink-muted">{recebidas.length} parcelas quitadas</p></div>
      </div>
      {gruposRecebidas.map(renderGrupo)}
      {recebidas.length===0&&<p className="rounded-lg border border-border bg-surface p-4 text-sm text-ink-muted">Ainda não há parcelas quitadas.</p>}
    </section>
    <p className="text-xs leading-relaxed text-ink-muted">Valores exclusivos da Sacra, individualizados por parcela. Sem confirmação de vencimento, o valor fica em conferência. Recebimentos pessoais de corretores ficam em controle separado. Casa Areal, Castanheiras, Flor das Águas e SQS 410 Bloco R não integram esta relação.</p>
  </section>;
}
