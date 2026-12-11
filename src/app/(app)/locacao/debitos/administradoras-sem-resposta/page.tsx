import Link from "next/link";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AlertTriangle, ArrowLeft, CircleHelp, MailWarning, CheckCircle2 } from "lucide-react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";

export const dynamic = "force-dynamic";
export const metadata = { title: "Retornos das Administradoras | VITRAL" };

type Solicitacao = {
  id:string; administradora_id:string|null; competencia:string; enviado_em:string;
  respondido_em:string|null; status:string; destinatario:string;
};
type Resposta = {solicitacao_id:string|null;administradora_id:string|null;recebido_em:string};
type Administradora = {id:string;nome:string;email_solicitacao:string|null;telefone:string|null;metodo_consulta:string;ativa:boolean};
type Resumo = {
  adm:Administradora; total:number; respondidas:number; semResposta:number;
  competenciasSemResposta:string[]; falhas:number; ultimoEnvio:string|null; destinatario:string|null;
};

const dataBR=(d:string|null)=>d?d.slice(0,10).split("-").reverse().join("/"):"—";
const seisMeses=()=>{
  const d=new Date();
  const a=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit"}).format(d).split("-");
  const base=new Date(Date.UTC(Number(a[0]),Number(a[1])-1-5,1,12));
  return base.toISOString().slice(0,10);
};

// Calculado fora do corpo do componente para evitar valor impuro na renderização.
async function limiteSemRespostaEmMilissegundos() {
  return Date.now() - 7 * 86_400_000;
}

export default async function RetornosAdministradorasPage(){
  const {user,usuario}=await getUsuarioAtual();
  if(!user||!usuario?.ativo||!usuario.tenant_id||!GESTORES.includes(usuario.nivel_acesso))redirect("/");
  const db=await createClient(), inicio=seisMeses();
  const [{data:administradoras,error:e1},{data:pedidos,error:e2},{data:respostas,error:e3}]=await Promise.all([
    db.from("condominio_administradoras").select("id,nome,email_solicitacao,telefone,metodo_consulta,ativa").eq("tenant_id",usuario.tenant_id).order("nome"),
    db.from("debitos_solicitacoes").select("id,administradora_id,competencia,enviado_em,respondido_em,status,destinatario")
      .eq("tenant_id",usuario.tenant_id).gte("competencia",inicio).order("enviado_em",{ascending:false}).limit(1500),
    (db as unknown as SupabaseClient).from("debitos_respostas_email").select("solicitacao_id,administradora_id,recebido_em")
      .eq("tenant_id",usuario.tenant_id).gte("recebido_em",inicio).limit(1500),
  ]);
  if(e1||e2||e3)return <div className="space-y-5"><CabecalhoPagina destaque titulo="Retornos das administradoras" descricao="Histórico de solicitações de condomínio."/><p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">Não foi possível carregar o histórico. Revise permissões e conexão.</p></div>;
  const adminList=(administradoras??[]) as Administradora[];
  const req=(pedidos??[]) as Solicitacao[];
  const reply=(respostas??[]) as Resposta[];
  const limite=await limiteSemRespostaEmMilissegundos(); // sete dias de tolerância
  const resumo:Resumo[]=adminList.filter(a=>a.metodo_consulta==="email").map(adm=>{
    const meus=req.filter(s=>s.administradora_id===adm.id);
    const porMes=new Map<string,Solicitacao[]>();
    meus.forEach(s=>porMes.set(s.competencia,[...(porMes.get(s.competencia)||[]),s]));
    let respondidas=0,semResposta=0,falhas=0;
    const competenciasSemResposta:string[]=[];
    for(const [competencia,solicitacoes] of porMes){
      const recebidas=reply.filter(r=>r.administradora_id===adm.id);
      const algumaResposta=solicitacoes.some(s=>["respondido","conferido"].includes(s.status)||Boolean(s.respondido_em)||
        recebidas.some(r=>r.solicitacao_id===s.id||
          (!r.solicitacao_id&&new Date(r.recebido_em).getTime()>=new Date(s.enviado_em).getTime())));
      const enviados=solicitacoes.filter(s=>s.status!=="falha");
      const semRespostaMaduro=enviados.some(s=>new Date(s.enviado_em).getTime()<limite);
      if(algumaResposta)respondidas++;
      else if(semRespostaMaduro){semResposta++;competenciasSemResposta.push(competencia)}
      if(solicitacoes.some(s=>s.status==="falha"))falhas++;
    }
    return {
      adm,total:porMes.size,respondidas,semResposta,competenciasSemResposta,
      falhas,ultimoEnvio:meus[0]?.enviado_em??null,destinatario:meus[0]?.destinatario??adm.email_solicitacao
    };
  }).sort((a,b)=>b.semResposta-a.semResposta||b.falhas-a.falhas||a.adm.nome.localeCompare(b.adm.nome,"pt-BR"));
  const recorrentes=resumo.filter(a=>a.semResposta>=2);
  const alertas=resumo.filter(a=>a.semResposta>=1||a.falhas>=1);
  const pendencias=resumo.reduce((s,a)=>s+a.semResposta,0);
  const titulo="text-xs font-semibold uppercase tracking-wide text-ink-muted";
  return <div className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <CabecalhoPagina destaque titulo="Administradoras — acompanhamento de respostas" descricao="Identifique contatos que deixam de responder a solicitações de condomínio com frequência."/>
      <Link href="/locacao/debitos?aba=solicitacoes" className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-ink"><ArrowLeft size={15}/> Solicitações</Link>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-border bg-surface p-4"><p className={titulo}>Sem resposta recorrente</p><p className="mt-3 text-3xl font-bold tabular-nums text-ink">{recorrentes.length}</p><p className="mt-1 text-xs text-ink-muted">Administradoras com pelo menos dois meses sem retorno</p></div>
      <div className="rounded-xl border border-border bg-surface p-4"><p className={titulo}>Contatos para conferir</p><p className="mt-3 text-3xl font-bold tabular-nums text-ink">{alertas.length}</p><p className="mt-1 text-xs text-ink-muted">Sem resposta ou com registro de falha</p></div>
      <div className="rounded-xl border border-border bg-surface p-4"><p className={titulo}>Competências sem resposta</p><p className="mt-3 text-3xl font-bold tabular-nums text-ink">{pendencias}</p><p className="mt-1 text-xs text-ink-muted">Somente envios com pelo menos sete dias</p></div>
    </div>
    <div className="flex items-start gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted"><CircleHelp size={17} className="mt-0.5 shrink-0"/><p>Janela: seis competências mensais, a partir de {dataBR(inicio)}. Uma competência é considerada sem resposta quando houve solicitação enviada há mais de sete dias, sem resposta manual ou retorno identificado no Zoho. Duas ou mais competências nessa situação indicam reincidência. Isso é um indicador de contato, <strong>não comprovação de débito condominial</strong>.</p></div>
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-ink">Contatos das administradoras</h2>
        <Link href="/locacao/debitos?aba=ajustes" className="text-xs font-semibold text-brand hover:underline">Revisar cadastros</Link>
      </div>
      <div className="divide-y divide-border">
        {resumo.map(r=><div key={r.adm.id} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">{r.adm.nome}{r.semResposta>=2?<MailWarning size={16} className="text-rose-700"/>:r.semResposta===0&&r.total>0?<CheckCircle2 size={16} className="text-emerald-700"/>:null}</p>
            <p className="mt-1 break-all text-xs text-ink-muted">{r.adm.email_solicitacao??"Sem e-mail"}{r.adm.telefone?" · Tel.: "+r.adm.telefone:""}</p>
            <p className="mt-1 text-xs text-ink-muted">{r.total} competência(s) consultada(s) · {r.respondidas} com retorno · {r.falhas} com falha de envio</p>
          </div>
          <div className="flex items-center gap-3">
            {r.semResposta>=2?<span className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">Revisar contato · {r.semResposta} meses</span>:
              r.semResposta===1?<span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">1 mês sem retorno</span>:
              <span className="rounded-full bg-background px-3 py-1.5 text-xs font-semibold text-ink-muted">{r.total?"Sem reincidência":"Sem histórico"}</span>}
            <Link href="/locacao/debitos?aba=ajustes" className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-brand hover:bg-background">Conferir e-mail</Link>
          </div>
        </div>)}
        {!resumo.length&&<p className="p-6 text-center text-sm text-ink-muted">Nenhuma administradora cadastrada para consulta por e-mail.</p>}
      </div>
    </section>
    <p className="flex items-center gap-2 text-xs text-ink-muted"><AlertTriangle size={15}/> A falta de retorno no Zoho também pode decorrer de erro de sincronização ou resposta enviada de outro endereço. Confirme no webmail antes de alterar o cadastro.</p>
  </div>;
}