import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { BotaoEnviar } from "@/components/botao-enviar";
import { salvarComissaoFinanciamento, salvarPagamentosFinanciamento } from "./actions";
import { ArrowUpRight, CalendarClock, CheckCircle2, CircleAlert, Wallet } from "lucide-react";

const dinheiro=(v:number)=>v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const brData=(v:string|null)=>v?v.slice(0,10).split("-").reverse().join("/"):"Não informada";
const campo="mt-1 block min-h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm text-ink";
const txt="text-xs font-semibold text-ink-muted";
function calcular(r:{comissao_banco:number|null;jefte_conduziu:boolean;jefte_captou:boolean;indicador_id:string|null;plinio_percentual:number;indicacao_percentual:number}) {
  const banco=Number(r.comissao_banco??0);
  const je=banco*((r.jefte_conduziu?20:0)+(r.jefte_captou?25:0))/100;
  const pl=banco*(r.jefte_conduziu?Number(r.plinio_percentual):0)/100;
  const ind=banco*(r.indicador_id?Number(r.indicacao_percentual):0)/100;
  const round=(n:number)=>Math.round(n*100)/100;
  return {je:round(je),pl:round(pl),ind:round(ind),sacra:round(banco-round(je)-round(pl)-round(ind))};
}
export const metadata={title:"Comissões de Financiamento | Vitral"};
export default async function ComissoesFinanciamentoPage({searchParams}:{searchParams:Promise<{mes?:string;situacao?:string}>}) {
  const {user,usuario}=await getUsuarioAtual();
  if(!user||!usuario?.ativo||!usuario.tenant_id||!GESTORES.includes(usuario.nivel_acesso)) redirect("/");
  const {mes,situacao}=await searchParams;
  const db=await createClient();
  const [{data:processos,error:erroProcessos},{data:registros,error:erroRegistros},{data:corretores}] = await Promise.all([
    db.from("processos")
      .select("id,numero_processo,valor_financiado,status,responsavel_id,numero_proposta_contrato,comprador_id,clientes:comprador_id(nome),bancos:banco_id(nome)")
      .eq("tenant_id",usuario.tenant_id).eq("categoria","financiamento").neq("status","cancelado")
      .order("data_criacao",{ascending:false}).limit(180),
    db.from("financeiro_comissoes_financiamento").select("*").eq("tenant_id",usuario.tenant_id),
    db.from("corretores").select("id,nome").eq("tenant_id",usuario.tenant_id).order("nome")
  ]);
  if(erroProcessos||erroRegistros) return <p className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">Não foi possível carregar o controle. Confira sua conexão e suas permissões.</p>;
  const dados=new Map((registros??[]).map(r=>[r.processo_id,r]));
  const vazio={
    contrato_gerado_em:null,mes_previsao:null,comissao_banco:null,
    jefte_conduziu:false,jefte_captou:false,indicador_id:null,
    plinio_percentual:10,indicacao_percentual:20,
    banco_recebido:0,banco_recebido_em:null,
    jefte_pago:0,jefte_pago_em:null,plinio_pago:0,plinio_pago_em:null,indicador_pago:0,indicador_pago_em:null,
    observacoes:null
  };
  const linhas=(processos??[]).map(p=>{
    const c=dados.get(p.id)??vazio;
    const rateio=calcular(c);
    const falta=Number(c.comissao_banco??0)-Number(c.banco_recebido);
    const situacaoRegistro=c.comissao_banco===null?"apurar":falta>0.005?"aguardando":(
      rateio.je-Number(c.jefte_pago)>0.005 || rateio.pl-Number(c.plinio_pago)>0.005 || rateio.ind-Number(c.indicador_pago)>0.005)?"repassar":"quitado";
    const cliente=Array.isArray(p.clientes)?p.clientes[0]?.nome:p.clientes?.nome;
    const banco=Array.isArray(p.bancos)?p.bancos[0]?.nome:p.bancos?.nome;
    return {p,c,rateio,situacao:situacaoRegistro,cliente:cliente??p.numero_processo,banco:banco??"Banco não informado"};
  });
  const mesValidado=mes&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(mes)?mes:"";
  const filtradas=linhas.filter(l=>(!mesValidado||l.c.mes_previsao?.slice(0,7)===mesValidado)&&(!situacao||situacao==="todos"||l.situacao===situacao));
  const totalBanco=linhas.reduce((s,l)=>s+Number(l.c.comissao_banco??0),0);
  const bancoRecebido=linhas.reduce((s,l)=>s+Number(l.c.banco_recebido),0);
  const previstoJ=linhas.reduce((s,l)=>s+l.rateio.je,0);
  const previstoP=linhas.reduce((s,l)=>s+l.rateio.pl,0);
  const devidoJ=linhas.reduce((s,l)=>s+l.rateio.je-Number(l.c.jefte_pago),0);
  const devidoP=linhas.reduce((s,l)=>s+l.rateio.pl-Number(l.c.plinio_pago),0);
  const apurar=linhas.filter(l=>l.c.comissao_banco===null).length;
  const cartao="rounded-xl border border-border bg-surface p-4";
  return <main className="financeiro-ui min-w-0 space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <CabecalhoPagina titulo="Comissões de Financiamento" descricao="Acompanhe o recebido do banco, a previsão e os repasses do Jefté, Plínio e corretores indicadores." />
      <Link href="/financiamentos?aba=andamento" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-brand">Processos <ArrowUpRight size={16}/></Link>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className={cartao}><p className="text-xs text-ink-muted">Comissões bancárias previstas</p><p className="mt-2 text-lg font-bold tabular-nums text-ink">{dinheiro(totalBanco)}</p><p className="mt-1 text-xs text-ink-muted">{apurar} operação(ões) sem valor informado</p></div>
      <div className={cartao}><p className="text-xs text-ink-muted">Banco já repassou</p><p className="mt-2 text-lg font-bold tabular-nums text-emerald-700">{dinheiro(bancoRecebido)}</p><p className="mt-1 text-xs text-ink-muted">Restante: {dinheiro(totalBanco-bancoRecebido)}</p></div>
      <div className={cartao}><p className="text-xs text-ink-muted">Comissões do Jefté</p><p className="mt-2 text-lg font-bold tabular-nums text-ink">{dinheiro(previstoJ)}</p><p className="mt-1 text-xs text-ink-muted">A repassar: {dinheiro(devidoJ)}</p></div>
      <div className={cartao}><p className="text-xs text-ink-muted">Minha participação · Plínio</p><p className="mt-2 text-lg font-bold tabular-nums text-ink">{dinheiro(previstoP)}</p><p className="mt-1 text-xs text-ink-muted">A repassar: {dinheiro(devidoP)}</p></div>
    </div>
    <div className="rounded-xl border border-border bg-surface p-4 text-sm text-ink-muted">
      <p><strong className="text-ink">Regras:</strong> condução Jefté 20%; captação ativa cumulativa +25%; Plínio 10% nas operações conduzidas pelo Jefté; indicação 20% para o corretor selecionado. O saldo pertence à Sacra. A base é a comissão do correspondente bancário, não o valor financiado.</p>
      <p className="mt-2">A previsão cai no <strong>mês seguinte à geração do contrato</strong>, sem presumir dia do pagamento. A tela é de controle gerencial: não cria automaticamente lançamentos ou baixas no caixa da Sacra.</p>
    </div>
    <form className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-3">
      <label className={txt}>Mês previsto<input type="month" name="mes" defaultValue={mesValidado} className={campo}/></label>
      <label className={txt}>Situação<select name="situacao" defaultValue={situacao??"todos"} className={campo}>
        <option value="todos">Todas</option><option value="apurar">A apurar</option><option value="aguardando">A receber do banco</option><option value="repassar">Repasses pendentes</option><option value="quitado">Quitadas</option>
      </select></label>
      <button type="submit" className="min-h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white">Filtrar</button>
      <Link href="/financeiro/comissoes-financiamento" className="min-h-10 rounded-lg border border-border px-4 py-2.5 text-sm text-ink">Limpar</Link>
      <span className="ml-auto text-xs text-ink-muted">{filtradas.length} processo(s) · {linhas.length} total</span>
    </form>
    <div className="space-y-3">
      {filtradas.map(({p,c,rateio,situacao:st,cliente,banco})=><details key={p.id} className="group overflow-hidden rounded-xl border border-border bg-surface">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 hover:bg-background sm:p-5">
          <div><p className="font-semibold text-ink">{cliente}</p><p className="mt-1 text-xs text-ink-muted">{p.numero_processo} · {banco} · Financiado: {dinheiro(Number(p.valor_financiado??0))}</p></div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-right"><p className="font-bold tabular-nums text-ink">{c.comissao_banco===null?"Comissão a apurar":dinheiro(Number(c.comissao_banco))}</p><p className="mt-1 text-xs text-ink-muted">Prev.: {c.mes_previsao?new Intl.DateTimeFormat("pt-BR",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(c.mes_previsao+"T12:00:00Z")):"Sem data do contrato"}</p></div>
            <span className={"rounded-full border px-2.5 py-1 text-[11px] font-bold "+(st==="quitado"?"border-emerald-200 bg-emerald-50 text-emerald-800":st==="apurar"?"border-border bg-background text-ink-muted":"border-amber-200 bg-amber-50 text-amber-900")}>{st==="apurar"?"A apurar":st==="aguardando"?"A receber do banco":st==="repassar"?"Repasses pendentes":"Quitado"}</span>
            <span className="text-ink-muted transition group-open:rotate-180">⌄</span>
          </div>
        </summary>
        <div className="space-y-4 border-t border-border p-4 sm:p-5">
          <form action={salvarComissaoFinanciamento} className="space-y-3 rounded-xl border border-border bg-background p-4">
            <input type="hidden" name="processo_id" value={p.id}/>
            <h3 className="text-sm font-bold text-ink">1. Configurar comissão e rateio</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={txt}>Contrato gerado em<input type="date" name="contrato_gerado_em" defaultValue={c.contrato_gerado_em??""} className={campo}/></label>
              <label className={txt}>Comissão do banco (R$)<input type="number" step="0.01" min="0" name="comissao_banco" defaultValue={c.comissao_banco??""} className={campo} placeholder="Não informada"/></label>
              <label className={txt}>Corretor indicador<select name="indicador_id" defaultValue={c.indicador_id??""} className={campo}><option value="">Sem indicação</option>{(corretores??[]).map(cor=><option key={cor.id} value={cor.id}>{cor.nome}</option>)}</select></label>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="jefte_conduziu" defaultChecked={c.jefte_conduziu}/>Jefté conduziu · 20%</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="jefte_captou" defaultChecked={c.jefte_captou}/>Jefté fez captação ativa · +25%</label>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={txt}>Plínio (%)<input name="plinio_percentual" type="number" step="0.01" min="0" max="100" defaultValue={Number(c.plinio_percentual)} className={campo}/></label>
              <label className={txt}>Indicação (%)<input name="indicacao_percentual" type="number" step="0.01" min="0" max="100" defaultValue={Number(c.indicacao_percentual)} className={campo}/></label>
              <label className={txt}>Observações<input name="observacoes" defaultValue={c.observacoes??""} className={campo} placeholder="Ex.: data informada pela Caixa"/></label>
            </div>
            <div className="flex flex-wrap gap-4 rounded-lg border border-border bg-surface p-3 text-xs text-ink-muted">
              <span>Jefté: <strong className="text-ink">{dinheiro(rateio.je)}</strong></span>
              <span>Plínio: <strong className="text-ink">{dinheiro(rateio.pl)}</strong></span>
              <span>Indicador: <strong className="text-ink">{dinheiro(rateio.ind)}</strong></span>
              <span>Sacra: <strong className="text-ink">{dinheiro(rateio.sacra)}</strong></span>
            </div>
            <BotaoEnviar className="min-h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white" textoEnviando="Salvando…">Salvar rateio</BotaoEnviar>
          </form>
          {c.comissao_banco!==null&&<form action={salvarPagamentosFinanciamento} className="space-y-3 rounded-xl border border-border bg-background p-4">
            <input type="hidden" name="processo_id" value={p.id}/>
            <h3 className="text-sm font-bold text-ink">2. Conciliação do banco e repasses</h3>
            <p className="text-xs text-ink-muted">Valores acumulados recebidos/pagos. Não são novos pagamentos a cada salvamento. Para cada valor maior que zero, informe a data do último recebimento.</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {([
                ["banco","Banco recebeu?","banco_recebido","banco_recebido_em",Number(c.banco_recebido),c.banco_recebido_em,Number(c.comissao_banco)],
                ["jefte","Jefté recebeu","jefte_pago","jefte_pago_em",Number(c.jefte_pago),c.jefte_pago_em,rateio.je],
                ["plinio","Plínio recebeu","plinio_pago","plinio_pago_em",Number(c.plinio_pago),c.plinio_pago_em,rateio.pl],
                ["indicador","Indicador recebeu","indicador_pago","indicador_pago_em",Number(c.indicador_pago),c.indicador_pago_em,rateio.ind]
              ] as const).map(([id,titulo,valorCampo,dataCampo,valorPago,dataPago,max])=><div key={id} className="rounded-lg border border-border bg-surface p-3">
                <p className="text-xs font-semibold text-ink">{titulo}</p>
                <p className="mt-1 text-xs text-ink-muted">Previsto {dinheiro(max)}</p>
                <label className={txt}>Acumulado (R$)<input type="number" name={valorCampo} min="0" max={max} step="0.01" required defaultValue={valorPago} className={campo}/></label>
                <label className={txt}>Última data<input type="date" name={dataCampo} defaultValue={dataPago??""} className={campo}/></label>
                <p className="mt-2 text-xs font-semibold text-ink-muted">Falta {dinheiro(Math.max(0,max-valorPago))}</p>
              </div>)}
            </div>
            <BotaoEnviar className="min-h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white" textoEnviando="Registrando…">Salvar recebimentos e repasses</BotaoEnviar>
          </form>}
          <Link href={`/processos/${p.id}`} className="inline-flex items-center gap-2 text-xs font-semibold text-brand hover:underline">Abrir processo de financiamento <ArrowUpRight size={14}/></Link>
        </div>
      </details>)}
      {!filtradas.length&&<div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center"><CircleAlert className="mx-auto mb-3 text-ink-muted"/><p className="text-sm text-ink-muted">Nenhum processo encontrado para esses filtros.</p></div>}
    </div>
    <p className="flex items-center gap-2 text-xs text-ink-muted"><Wallet size={14}/> Repasses são registrados separadamente para cada participante. Para incluir no fluxo de caixa oficial, concilie os pagamentos com os lançamentos financeiros.</p>
  </main>;
}
