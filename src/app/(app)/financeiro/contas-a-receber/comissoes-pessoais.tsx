import { createClient } from "@/lib/supabase/server";
import { adicionarComissaoPessoal,atualizarRecebimentoPessoal,excluirComissaoPessoal } from "./comissoes-pessoais-actions";

const brl=(n:number)=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const dataBr=(x:string|null)=>x?x.split("-").reverse().join("/"):"—";

export async function ComissoesPessoais() {
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user) return null;
  const {data:registros,error}=await db.from("financeiro_comissoes_pessoais")
    .select("id,imovel,codigo_san,parcela_numero,parcelas_total,valor_previsto,valor_recebido,data_prevista,data_recebida,observacoes")
    .eq("usuario_id",user.id).order("criado_em",{ascending:false});
  if(error) return <p className="text-sm text-rose-700">Não foi possível carregar suas comissões pessoais.</p>;
  const lista=registros??[];
  const previsto=lista.reduce((s,r)=>s+Number(r.valor_previsto),0);
  const recebido=lista.reduce((s,r)=>s+Number(r.valor_recebido),0);
  const input="min-h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink";
  return <section id="minhas-comissoes" className="mt-5 space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-[11px] font-bold uppercase tracking-widest text-brand">Controle particular</p>
        <h2 className="mt-1 text-xl font-bold text-ink">Minhas comissões</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">Controle privado da sua participação. Não altera o caixa ou os lançamentos da Sacra. Registre valores recebidos para copiar à sua planilha.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2"><a href="/financeiro/comissoes-pessoais/exportar" className="rounded-lg border border-brand/30 bg-brand-soft px-3 py-2 text-xs font-semibold text-brand hover:opacity-80">Exportar CSV para planilha</a><span className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-ink-muted">Somente você tem acesso aos seus dados</span></div>
    </div>
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      <div className="rounded-xl border border-border bg-background p-3"><p className="text-xs text-ink-muted">Previsto</p><p className="mt-2 break-words text-base font-bold tabular-nums sm:text-xl">{brl(previsto)}</p></div>
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3"><p className="text-xs text-emerald-800">Recebido</p><p className="mt-2 break-words text-base font-bold tabular-nums text-emerald-900 sm:text-xl">{brl(recebido)}</p></div>
      <div className="rounded-xl border border-border bg-background p-3"><p className="text-xs text-ink-muted">Falta entrar</p><p className="mt-2 break-words text-base font-bold tabular-nums sm:text-xl">{brl(previsto-recebido)}</p></div>
    </div>
    <details className="rounded-xl border border-border bg-background">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-brand">+ Adicionar uma comissão ou parcela</summary>
      <form action={adicionarComissaoPessoal} className="grid gap-3 border-t border-border p-4 sm:grid-cols-4">
        <label className="sm:col-span-2 text-xs font-semibold text-ink-muted">Imóvel ou venda<input name="imovel" className={input+" mt-1"} required placeholder="Ex.: Casa Park Way" /></label>
        <label className="text-xs font-semibold text-ink-muted">SAN (opcional)<input name="codigo_san" className={input+" mt-1"} placeholder="1094321"/></label>
        <label className="text-xs font-semibold text-ink-muted">Valor previsto (R$)<input name="valor_previsto" type="number" step="0.01" min="0" className={input+" mt-1"} required/></label>
        <label className="text-xs font-semibold text-ink-muted">Parcela<input name="parcela_numero" type="number" min="1" max="24" defaultValue="1" className={input+" mt-1"}/></label>
        <label className="text-xs font-semibold text-ink-muted">Total de parcelas<input name="parcelas_total" type="number" min="1" max="24" defaultValue="1" className={input+" mt-1"}/></label>
        <label className="text-xs font-semibold text-ink-muted">Previsão (opcional)<input name="data_prevista" type="date" className={input+" mt-1"}/></label>
        <label className="text-xs font-semibold text-ink-muted">Observações<input name="observacoes" className={input+" mt-1"} placeholder="Condição de pagamento"/></label>
        <button type="submit" className="min-h-10 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white sm:col-span-4">Salvar comissão pessoal</button>
      </form>
    </details>
    {lista.length===0 ? <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-ink-muted">Nenhuma comissão pessoal registrada. Cadastre uma parcela acima para iniciar seu acompanhamento.</div> :
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-background text-xs text-ink-muted"><tr><th className="p-3">Imóvel / parcela</th><th className="p-3">Previsto</th><th className="p-3">Recebido</th><th className="p-3">Saldo</th><th className="p-3">Data</th><th className="p-3">Atualizar</th></tr></thead>
        <tbody className="divide-y divide-border">{lista.map(r=><tr key={r.id} className="align-top">
          <td className="p-3"><p className="font-semibold text-ink">{r.imovel}</p><p className="text-xs text-ink-muted">Parcela {r.parcela_numero}/{r.parcelas_total}{r.codigo_san?" · SAN "+r.codigo_san:""}</p>{r.observacoes&&<p className="mt-1 max-w-[240px] text-xs text-ink-muted">{r.observacoes}</p>}</td>
          <td className="p-3 tabular-nums">{brl(Number(r.valor_previsto))}</td>
          <td className="p-3 font-semibold tabular-nums text-emerald-700">{brl(Number(r.valor_recebido))}</td>
          <td className="p-3 tabular-nums">{brl(Number(r.valor_previsto)-Number(r.valor_recebido))}</td>
          <td className="p-3 text-xs text-ink-muted">{dataBr(r.data_recebida)}<p className="mt-1">Prev.: {dataBr(r.data_prevista)}</p></td>
          <td className="p-3"><form action={atualizarRecebimentoPessoal} className="flex flex-col gap-1.5">
            <input name="id" type="hidden" value={r.id}/>
            <input aria-label={"Total recebido em "+r.imovel} name="valor_recebido" type="number" min="0" max={Number(r.valor_previsto)} step="0.01" defaultValue={Number(r.valor_recebido)} className={input}/>
            <input aria-label={"Data do recebimento em "+r.imovel} name="data_recebida" type="date" defaultValue={r.data_recebida??""} className={input}/>
            <button className="min-h-9 rounded-lg bg-brand px-3 text-xs font-semibold text-white" type="submit">Salvar recebido</button>
          </form><form action={excluirComissaoPessoal} className="mt-2"><input type="hidden" name="id" value={r.id}/><button className="text-xs text-rose-700 hover:underline" type="submit">Excluir linha</button></form></td>
        </tr>)}</tbody>
      </table>
    </div>}
    <p className="text-xs text-ink-muted">Uso pessoal: estas informações não comprovam quitação contratual, não geram movimentação bancária e não integram o faturamento da Sacra.</p>
  </section>;
}
