import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, ClipboardList, House, MessageSquare, Plus, UsersRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { hojeISO } from "@/lib/data-br";
import { somarDiasISO } from "@/lib/inicio-v08";
import { dataISOValida, inicioSemana, rascunhoFeedback } from "@/lib/locacao-anuncios";
import type { Tables } from "@/lib/database.types";
import { lerTodasPaginas } from "@/lib/financeiro/resumo-lista";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { BotaoEnviar } from "@/components/botao-enviar";
import { BotaoCopiarLink } from "@/components/botao-copiar-link";
import { CARD_CLASS, INPUT_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { salvarAnuncio, salvarSemana, marcarFeedback } from "./actions";

type Anuncio = Tables<"locacao_anuncios">;
type Semana = Tables<"locacao_anuncios_semanas">;
const dataBR=(s:string)=>s.split("-").reverse().join("/");
const moeda=(n:number|null)=>n===null?"Não informado":(n/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const estados:Record<string,string>={ativo:"Ativo",pausado:"Pausado",locado:"Locado"};
function Campo({rotulo,children}: {rotulo:string;children:React.ReactNode}) {
  return <label className="block min-w-0 space-y-1"><span className="block text-xs font-semibold text-ink-muted">{rotulo}</span>{children}</label>;
}
function FormAnuncio({anuncio,hoje}:{anuncio?:Anuncio;hoje:string}) {
  return <form action={salvarAnuncio} className="space-y-3">
    {anuncio&&<input type="hidden" name="id" value={anuncio.id}/>}
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <Campo rotulo="Imóvel / referência"><input className={INPUT_CLASS} name="imovel" required maxLength={240} defaultValue={anuncio?.imovel}/></Campo>
      <Campo rotulo="Proprietário"><input className={INPUT_CLASS} name="proprietario" required maxLength={160} defaultValue={anuncio?.proprietario}/></Campo>
      <Campo rotulo="Valor anunciado (R$)"><input className={INPUT_CLASS} name="valor" type="number" min="0" max="1000000000" step="0.01" defaultValue={anuncio?.valor_centavos!=null?(anuncio.valor_centavos/100).toFixed(2):""}/></Campo>
      <Campo rotulo="Data de publicação"><input className={INPUT_CLASS} type="date" name="publicado_em" required defaultValue={anuncio?.publicado_em??hoje}/></Campo>
      <Campo rotulo="Portais / canais"><input className={INPUT_CLASS} name="portais" maxLength={1000} placeholder="DF Imóveis, W Imóveis, site..." defaultValue={anuncio?.portais}/></Campo>
      <Campo rotulo="Situação"><select className={INPUT_CLASS} name="status" defaultValue={anuncio?.status??"ativo"}>{Object.entries(estados).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Campo>
    </div>
    <Campo rotulo="Observações do anúncio"><textarea className={INPUT_CLASS} rows={2} name="observacoes" maxLength={4000} defaultValue={anuncio?.observacoes}/></Campo>
    <BotaoEnviar className={PRIMARY_BUTTON_CLASS}>Salvar anúncio</BotaoEnviar>
  </form>;
}
function FormSemana({anuncio,semana,inicio}:{anuncio:Anuncio;semana?:Semana;inicio:string}) {
  const metricas=[["visualizacoes","Visualizações (opcional)",semana?.visualizacoes],["contatos","Contatos recebidos",semana?.contatos],["visitas_agendadas","Visitas agendadas",semana?.visitas_agendadas],["visitas_realizadas","Visitas realizadas",semana?.visitas_realizadas],["propostas","Propostas recebidas",semana?.propostas]] as const;
  return <form action={salvarSemana} className="space-y-3">
    <input type="hidden" name="anuncio_id" value={anuncio.id}/><input type="hidden" name="semana_inicio" value={inicio}/>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{metricas.map(([chave,rotulo,valor])=><Campo key={chave} rotulo={rotulo}><input className={INPUT_CLASS} type="number" min="0" max="10000000" step="1" name={chave} required={chave!=="visualizacoes"} defaultValue={valor??""} placeholder={chave==="visualizacoes"?"Não informado":"0"}/></Campo>)}</div>
    <div className="grid gap-3 md:grid-cols-2">
      <Campo rotulo="Percepções e retorno das visitas"><textarea className={INPUT_CLASS} rows={3} name="percepcoes" maxLength={4000} defaultValue={semana?.percepcoes} placeholder="Perfil da procura, comentários, objeções..."/></Campo>
      <Campo rotulo="Próximos passos"><textarea className={INPUT_CLASS} rows={3} name="proximos_passos" maxLength={4000} defaultValue={semana?.proximos_passos} placeholder="Ações a avaliar ou alinhadas com a equipe..."/></Campo>
    </div>
    {semana?.feedback_enviado_em&&<p className="text-xs text-amber-800">Salvar alterações reabre o feedback para revisão.</p>}
    <BotaoEnviar className={PRIMARY_BUTTON_CLASS}>Salvar e preparar feedback</BotaoEnviar>
  </form>;
}
export default async function AnunciosLocacaoPage({searchParams}:{searchParams:Promise<{semana?:string;status?:string}>}) {
  const {semana:semanaParam,status:statusParam}=await searchParams;
  const {user,usuario}=await getUsuarioAtual();
  if(!user||!usuario?.tenant_id||!usuario.ativo)redirect("/");
  const tenantId=usuario.tenant_id;
  const db=await createClient();
  const permissoes=await getPermissoesUsuario(db,user.id,usuario.nivel_acesso);
  if(!permissoes.temLocacao||permissoes.ehCorretor||permissoes.ehSocialMedia)redirect("/");
  const hoje=hojeISO(), atual=inicioSemana(hoje);
  const inicio=typeof semanaParam==="string"&&dataISOValida(semanaParam)?inicioSemana(semanaParam):somarDiasISO(atual,-7);
  const fim=somarDiasISO(inicio,6);
  const status=typeof statusParam==="string"&&["ativo","pausado","locado","todos"].includes(statusParam)?statusParam:"ativo";
  const caminho=(s:string,st=status)=>"/locacao/anuncios?semana="+s+"&status="+st;
  let anuncios:Anuncio[]|null=null, semanas:Semana[]|null=null;
  const [anunciosResp,semanasResp,edicao]=await Promise.allSettled([
    lerTodasPaginas((a,b)=>db.from("locacao_anuncios").select("*").eq("tenant_id",tenantId).order("publicado_em",{ascending:false}).order("id").range(a,b)),
    lerTodasPaginas((a,b)=>db.from("locacao_anuncios_semanas").select("*").eq("tenant_id",tenantId).eq("semana_inicio",inicio).order("id").range(a,b)),
    db.rpc("usuario_pode_editar"),
  ]);
  if(anunciosResp.status==="fulfilled")anuncios=anunciosResp.value.data;
  if(semanasResp.status==="fulfilled")semanas=semanasResp.value.data;
  const editar=edicao.status==="fulfilled"&&!!edicao.value.data;
  const carregado=anuncios!==null&&semanas!==null;
  const ativos=anuncios?.filter(a=>a.status==="ativo")??[];
  const lista=anuncios?.filter(a=>status==="todos"||a.status===status)??[];
  const semanasPorId=new Map((semanas??[]).map(s=>[s.anuncio_id,s]));
  const recorte=(semanas??[]).filter(s=>lista.some(a=>a.id===s.anuncio_id));
  const faltantes=lista.filter(a=>!semanasPorId.has(a.id)).length;
  const pendentes=recorte.filter(s=>!s.feedback_enviado_em).length;
  return <div className="w-full min-w-0 space-y-4">
    <Link href="/locacao?aba=resumo" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand">← Locação</Link>
    <CabecalhoPagina destaque titulo="Anúncios de locação" descricao="Acompanhe a divulgação dos imóveis e prepare o feedback semanal aos proprietários." acao={<Link href="/locacao/operacao?aba=portal" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand">Métricas por portal →</Link>}/>
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {[
        {titulo:"Anúncios ativos",valor:anuncios===null?"—":ativos.length,Icone:House,cor:"border-t-sky-600 text-sky-700"},
        {titulo:"Contatos na seleção",valor:carregado?recorte.reduce((n,s)=>n+s.contatos,0):"—",Icone:UsersRound,cor:"border-t-emerald-600 text-emerald-700"},
        {titulo:"Visitas realizadas",valor:carregado?recorte.reduce((n,s)=>n+s.visitas_realizadas,0):"—",Icone:CalendarDays,cor:"border-t-amber-600 text-amber-700"},
        {titulo:"Feedbacks a preparar / revisar",valor:carregado?faltantes+pendentes:"—",Icone:MessageSquare,cor:"border-t-brand text-brand"},
      ].map(({titulo,valor,Icone,cor})=><div key={titulo} className={CARD_CLASS+" border-t-[3px] p-4 "+cor}><p className="flex items-center gap-2 text-xs font-semibold text-ink-muted"><Icone size={18}/>{titulo}</p><p className="mt-2 text-2xl font-bold tabular-nums text-ink">{valor}</p></div>)}
    </section>
    <section className={CARD_CLASS+" space-y-3 p-4"}>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 font-bold text-ink"><CalendarDays size={18} className="text-brand"/> Semana de {dataBR(inicio)} a {dataBR(fim)}</h2><p className="mt-1 text-xs text-ink-muted">Somente métricas registradas manualmente. Sem registro não significa zero.</p></div><div className="flex flex-wrap gap-2"><Link className={SECONDARY_BUTTON_CLASS} href={caminho(somarDiasISO(inicio,-7))}>← Anterior</Link><Link className={SECONDARY_BUTTON_CLASS} href={caminho(atual)}>Semana atual</Link><Link className={SECONDARY_BUTTON_CLASS} href={caminho(somarDiasISO(inicio,7))}>Próxima →</Link></div></div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">{[["ativo","Ativos"],["pausado","Pausados"],["locado","Locados"],["todos","Todos"]].map(([s,t])=><Link key={s} href={caminho(inicio,s)} className={"rounded-lg border px-3 py-2 text-xs font-semibold "+(status===s?"border-brand bg-brand-soft text-brand":"border-border text-ink-muted hover:bg-background")}>{t}</Link>)}</div>
    </section>
    {editar&&<details className={CARD_CLASS+" border-t-[3px] border-t-brand"}><summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-bold text-brand"><Plus size={18}/> Novo anúncio manual</summary><div className="border-t border-border p-4"><FormAnuncio hoje={hoje}/></div></details>}
    {!carregado ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">Não foi possível carregar os anúncios e as semanas. Atualize a página para tentar novamente.</p> : lista.length===0 ? <div className={CARD_CLASS+" p-8 text-center"}><House size={28} className="mx-auto mb-3 text-brand"/><h2 className="font-bold">Nenhum anúncio nesta seleção</h2><p className="mt-1 text-sm text-ink-muted">{editar?"Cadastre os imóveis que estão em divulgação, um registro por imóvel.":"Não há registros para mostrar."}</p></div> : <div className="space-y-3">
      {lista.map(anuncio=>{
        const s=semanasPorId.get(anuncio.id);
        const feedback=s?rascunhoFeedback(anuncio,s):null;
        return <article key={anuncio.id} className={CARD_CLASS+" overflow-hidden border-t-[3px] border-t-sky-600"}>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/50 p-4"><div className="min-w-0"><h2 className="break-words text-base font-bold text-ink">{anuncio.imovel}</h2><p className="mt-1 text-xs text-ink-muted">Proprietário: {anuncio.proprietario} · {moeda(anuncio.valor_centavos)} · {anuncio.observacoes.includes("Data de publicação original e proprietário não informados")?"Incluído no Vitral em":"Publicado em"} {dataBR(anuncio.publicado_em)}</p>{anuncio.portais&&<p className="mt-1 break-words text-xs text-ink-muted">{anuncio.portais}</p>}</div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-sky-50 px-2 py-1 text-xs font-semibold text-sky-800">{estados[anuncio.status]??anuncio.status}</span><span className={"rounded-full px-2 py-1 text-xs font-semibold "+(s?.feedback_enviado_em?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-800")}>{s?.feedback_enviado_em?"Envio manual registrado":s?"Feedback a revisar":"Semana sem registro"}</span></div></header>
          {anuncio.observacoes&&<p className="border-b border-border px-4 py-3 text-xs text-ink-muted">{anuncio.observacoes}</p>}
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">{[["Visualizações",s?.visualizacoes],["Contatos",s?.contatos],["Visitas agendadas",s?.visitas_agendadas],["Visitas realizadas",s?.visitas_realizadas],["Propostas",s?.propostas]].map(([rotulo,valor])=><div key={rotulo} className="rounded-lg border border-border bg-background/30 p-3"><p className="text-xs text-ink-muted">{rotulo}</p><p className="mt-1 text-xl font-bold tabular-nums">{valor??"—"}</p></div>)}</div>
          {editar&&<details className="border-t border-border"><summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-semibold text-brand"><ClipboardList size={16}/>{s?"Editar acompanhamento da semana":"Registrar métricas da semana"}</summary><div className="border-t border-border p-4"><FormSemana anuncio={anuncio} semana={s} inicio={inicio}/></div></details>}
          {s&&feedback&&<details className="border-t border-border"><summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-semibold text-brand"><MessageSquare size={16}/> Feedback ao proprietário</summary><div className="space-y-3 border-t border-border p-4"><p className="text-xs text-ink-muted">Rascunho para revisar e enviar manualmente. O VITRAL não envia esta mensagem.</p><textarea aria-label="Rascunho do feedback" readOnly value={feedback} rows={11} className={INPUT_CLASS+" resize-y"}/><div className="flex flex-wrap items-center gap-3"><BotaoCopiarLink texto={feedback} rotulo="Copiar feedback"/>{editar&&<form action={marcarFeedback}><input type="hidden" name="id" value={s.id}/><input type="hidden" name="enviado" value={s.feedback_enviado_em?"nao":"sim"}/><BotaoEnviar className={SECONDARY_BUTTON_CLASS}>{s.feedback_enviado_em?"Reabrir feedback":"Registrar envio manual"}</BotaoEnviar></form>}{s.feedback_enviado_em&&<span className="text-xs text-ink-muted">Registrado em {new Date(s.feedback_enviado_em).toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo"})}</span>}</div></div></details>}
          {editar&&<details className="border-t border-border"><summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-ink-muted">Editar dados do anúncio</summary><div className="border-t border-border p-4"><FormAnuncio anuncio={anuncio} hoje={hoje}/></div></details>}
        </article>;
      })}
    </div>}
  </div>;
}
