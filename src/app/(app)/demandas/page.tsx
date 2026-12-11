import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Mic, CalendarClock, CheckCircle2, ClipboardList, Plus, Search, AlertTriangle, CalendarDays, Repeat2, PauseCircle, PlayCircle, Trash2, Tags, LayoutGrid, List, ChevronDown, SlidersHorizontal } from "lucide-react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { CARD_CLASS, INPUT_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { criarDemanda, criarRecorrenciaDemanda, alternarRecorrenciaDemanda, marcarNotificacaoDemandaLida, criarCategoriaDemanda, alternarCategoriaDemanda, concluirDemandaKanban } from "./actions";
import { DitadoDemandas } from "./ditado-demandas";
import { BotaoEnviar } from "@/components/botao-enviar";
import { CartaoTarefasLocacao } from "@/components/cartao-tarefas-locacao";
import { carregarTarefasLocacao } from "@/lib/tarefas-locacao";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { comPrazo } from "@/lib/com-prazo";
import { NotificacoesPush } from "./notificacoes-push";

type Situacao = "pendente"|"em_andamento"|"aguardando"|"bloqueada"|"concluida";
const LABEL: Record<Situacao,string> = {
  pendente:"Pendente", em_andamento:"Em andamento", aguardando:"Aguardando terceiros",
  bloqueada:"Bloqueada", concluida:"Concluída",
};
const PRIORIDADE: Record<string,string> = {
  baixa:"Baixa",normal:"Normal",alta:"Alta",urgente:"Urgente",
};
const estiloStatus: Record<Situacao,string> = {
  pendente:"bg-background text-ink-muted", em_andamento:"bg-sky-50 text-sky-800",
  aguardando:"bg-amber-50 text-amber-800", bloqueada:"bg-rose-50 text-rose-800",
  concluida:"bg-emerald-50 text-emerald-800",
};
const hojeSP = () => { const p=new Intl.DateTimeFormat("en-US",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()); const v=(t:string)=>p.find(x=>x.type===t)?.value??""; return [v("year"),v("month"),v("day")].join("-"); };
const fmt = (data:string|null) => data ? data.slice(0,10).split("-").reverse().join("/") : "Sem prazo";

export default async function DemandasPage({searchParams}:{
  searchParams:Promise<{q?:string;status?:string;escopo?:string;prazo?:string;categoria?:string;modo?:string}>;
}) {
  const { user, usuario } = await getUsuarioAtual();
  if(!user || !usuario?.tenant_id || !usuario.ativo) redirect("/login");
  const gestor=["diretor","gerente"].includes(usuario.nivel_acesso);
  const sp=await searchParams;
  const modo=sp.modo==="lista"?"lista":"kanban";
  const supabase=await createClient();
  const agora=hojeSP();
  const lembretesLocacao = getPermissoesUsuario(supabase, user.id, usuario.nivel_acesso).then(async ({ temLocacao }) => {
    if (!temLocacao) return [];
    return (await carregarTarefasLocacao(supabase, agora, "mes")).filter(t => !t.concluida && t.data <= agora);
  });
  const [rDemandas,rAvisos,rEquipe,rRotinas,rCategorias,rotinasLocacao]=await Promise.all([
    supabase.from("demandas")
      .select("id,titulo,descricao,status,prioridade,prazo,responsavel_id,solicitante_id,criada_em,concluida_em,categoria_id")
      .eq("tenant_id",usuario.tenant_id).is("excluida_em",null).order("criada_em",{ascending:false}).limit(250),
    supabase.from("demandas_notificacoes")
      .select("id,demanda_id,titulo,mensagem,criada_em,demandas!inner(excluida_em)")
      .eq("tenant_id",usuario.tenant_id).eq("destinatario_id",user.id)
      .is("demandas.excluida_em",null)
      .is("lida_em",null).order("criada_em",{ascending:false}).limit(12),
    supabase.from("usuarios").select("id,nome,ativo")
      .eq("tenant_id",usuario.tenant_id).eq("ativo",true).order("nome"),
    gestor ? supabase.from("demandas_recorrencias")
      .select("id,titulo,responsavel_id,periodicidade,proxima_data,ativa,prioridade,categoria_id")
      .eq("tenant_id",usuario.tenant_id).order("ativa",{ascending:false}).order("proxima_data",{ascending:true}).limit(80)
      : Promise.resolve({data:[] as {id:string;titulo:string;responsavel_id:string;periodicidade:string;proxima_data:string;ativa:boolean;prioridade:string;categoria_id:string|null}[]}),
    supabase.from("demandas_categorias").select("id,nome,ativa")
      .eq("tenant_id",usuario.tenant_id).order("nome"),
    comPrazo(lembretesLocacao, 8000, []),
  ]);
  if(rDemandas.error || rAvisos.error || rEquipe.error || rCategorias.error) {
    return <div role="alert" className="rounded-xl border border-rose-200 p-5 text-sm text-rose-800">
      Não foi possível carregar a Central de Demandas. {rDemandas.error?.message||rAvisos.error?.message||rEquipe.error?.message||rCategorias.error?.message}
    </div>;
  }
  const tarefas = rDemandas.data??[];
  const equipe=rEquipe.data??[];
  const categorias=rCategorias.data??[];
  const categoriasAtivas=categorias.filter(c=>c.ativa);
  const nomesCategoria=new Map(categorias.map(c=>[c.id,c.nome]));
  const categoriaFiltro=categorias.some(c=>c.id===sp.categoria)?sp.categoria??"":"";
  const nomes=new Map(equipe.map(u=>[u.id,u.nome]));
  const buscar=(sp.q??"").trim().toLocaleLowerCase("pt-BR");
  const statusValido=sp.status==="todas"?"todas":Object.prototype.hasOwnProperty.call(LABEL,sp.status??"") ? sp.status! : "";
  const escopo=sp.escopo==="minhas"||!gestor?"minhas":"todas";
  const prazoFiltro=["atrasadas","hoje","futuras","sem_prazo"].includes(sp.prazo??"")?sp.prazo??"":"";
  const universo=tarefas.filter(d=>escopo!=="minhas"||d.responsavel_id===user.id);
  const contagens={
    atrasadas:universo.filter(d=>d.status!=="concluida"&&!!d.prazo&&d.prazo<agora).length,
    hoje:universo.filter(d=>d.status!=="concluida"&&d.prazo===agora).length,
    futuras:universo.filter(d=>d.status!=="concluida"&&!!d.prazo&&d.prazo>agora).length,
    concluidas:universo.filter(d=>d.status==="concluida").length,
  };
  const prioridadePeso:Record<string,number>={urgente:0,alta:1,normal:2,baixa:3};
  const filtradas=universo
    .filter(d=>statusValido==="todas"||(statusValido?d.status===statusValido:d.status!=="concluida"))
    .filter(d=>!categoriaFiltro||d.categoria_id===categoriaFiltro)
    .filter(d=>!prazoFiltro||(d.status!=="concluida"&&(
      prazoFiltro==="atrasadas"?!!d.prazo&&d.prazo<agora:
      prazoFiltro==="hoje"?d.prazo===agora:
      prazoFiltro==="futuras"?!!d.prazo&&d.prazo>agora:!d.prazo)))
    .filter(d=>!buscar||[d.titulo,d.descricao,nomes.get(d.responsavel_id)].some(v=>v?.toLocaleLowerCase("pt-BR").includes(buscar)))
    .sort((a,b)=>(a.status==="concluida"?1:0)-(b.status==="concluida"?1:0)||
      (a.prazo??"9999").localeCompare(b.prazo??"9999")||
      (prioridadePeso[a.prioridade]??2)-(prioridadePeso[b.prioridade]??2));
  const coresPrioridade:Record<string,string>={
    urgente:"bg-rose-100 text-rose-800",alta:"bg-orange-100 text-orange-800",
    normal:"bg-sky-100 text-sky-800",baixa:"bg-slate-100 text-slate-700",
  };
  // Kanban de pessoas (não de status): usa as mesmas demandas já filtradas,
  // respeitando a restrição "minhas demandas" para colaboradores sem acesso gerencial.
  const demandasPorResponsavel = new Map<string,typeof filtradas>();
  for (const d of filtradas) {
    if(!demandasPorResponsavel.has(d.responsavel_id)) demandasPorResponsavel.set(d.responsavel_id,[]);
    demandasPorResponsavel.get(d.responsavel_id)!.push(d);
  }
  const colunas = [
    ...equipe.map(u=>({id:u.id,nome:u.nome,demandas:demandasPorResponsavel.get(u.id)??[]})),
    ...[...demandasPorResponsavel.entries()]
      .filter(([id])=>!equipe.some(u=>u.id===id))
      .map(([id,demandas])=>({id,nome:"Colaborador inativo",demandas})),
  ].filter(c=>c.demandas.length>0).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
  const modoLink=(proximo:"kanban"|"lista")=>{
    const qs=new URLSearchParams();
    if(sp.q) qs.set("q",sp.q);
    if(statusValido) qs.set("status",statusValido);
    if(categoriaFiltro) qs.set("categoria",categoriaFiltro);
    if(prazoFiltro) qs.set("prazo",prazoFiltro);
    if(gestor&&escopo==="minhas") qs.set("escopo","minhas");
    qs.set("modo",proximo);
    return "/demandas?"+qs.toString();
  };
  const cartaoDemanda=(d:typeof filtradas[number],compacto:boolean)=>{
    const status=d.status as Situacao;
    const atrasada=!!d.prazo&&d.prazo<agora&&status!=="concluida";
    const venceHoje=d.prazo===agora&&status!=="concluida";
    const href="/demandas/"+d.id;
    const podeConcluir=compacto && status!=="concluida" && (gestor || d.responsavel_id===user.id);
    return <div key={d.id}
      className={CARD_CLASS+" space-y-3 transition hover:border-brand/40 hover:shadow-sm "+(compacto?"p-3":"p-4")+(atrasada?" border-rose-200":"")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={"rounded-md px-2 py-1 text-xs font-semibold "+(estiloStatus[status]??"bg-background text-ink")}>{LABEL[status]??d.status}</span>
        <span className={"text-xs font-semibold "+(atrasada?"text-rose-700":venceHoje?"text-amber-700":"text-ink-muted")}>
          {atrasada?"Vencida · ":venceHoje?"Vence hoje · ":"Prazo: "}{fmt(d.prazo)}
        </span>
      </div>
      <h3 className="text-sm font-semibold leading-6 text-ink">
        <Link href={href} className="rounded-sm hover:text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">{d.titulo}</Link>
      </h3>
      <span className="inline-flex rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-ink-muted">
        {nomesCategoria.get(d.categoria_id??"")??"Sem categoria"}
      </span>
      {d.descricao&&<p className="line-clamp-2 text-xs leading-5 text-ink-muted">{d.descricao}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-ink-muted">
        <span>{!compacto&&<>Responsável: <strong className="text-ink">{nomes.get(d.responsavel_id)??"Colaborador"}</strong></>}</span>
        <span className={"rounded-lg px-2 py-1 text-xs font-semibold "+(coresPrioridade[d.prioridade]??coresPrioridade.normal)}>
          {PRIORIDADE[d.prioridade]??d.prioridade}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={href} className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-brand hover:underline">
          Abrir demanda
        </Link>
        {podeConcluir && <form action={concluirDemandaKanban} className="ml-auto">
          <input type="hidden" name="demanda_id" value={d.id}/>
          <BotaoEnviar className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100" textoEnviando="Concluindo…">
            <CheckCircle2 size={16}/> Concluir
          </BotaoEnviar>
        </form>}
      </div>
    </div>;
  };
  return <main className="w-full min-w-0 space-y-4">
    <CabecalhoPagina titulo="Central de Demandas"
      descricao="Distribua atividades e acompanhe o andamento de cada colaborador. Todo pedido fica registrado, com responsável e histórico."
      acao={<div className="flex flex-wrap items-center gap-2">
        {gestor&&<Link href="/demandas/lixeira" className={SECONDARY_BUTTON_CLASS}><Trash2 size={16}/> Lixeira</Link>}
        <Link href="/demandas/resumo" className={SECONDARY_BUTTON_CLASS}><ClipboardList size={16}/> Fechamento do dia</Link>
      </div>}/>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {[
        {t:"Vencidas",n:contagens.atrasadas,icon:AlertTriangle,cor:"text-rose-700",fundo:"border-rose-200 bg-rose-50/50"},
        {t:"Vencem hoje",n:contagens.hoje,icon:CalendarClock,cor:"text-amber-700",fundo:"border-amber-200 bg-amber-50/50"},
        {t:"Próximas",n:contagens.futuras,icon:CalendarDays,cor:"text-sky-700",fundo:"border-sky-200 bg-sky-50/50"},
        {t:"Concluídas",n:contagens.concluidas,icon:CheckCircle2,cor:"text-emerald-700",fundo:"border-emerald-200 bg-emerald-50/50"},
      ].map(({t,n,icon:Icon,cor,fundo})=><div key={t} className={`rounded-xl border p-3 sm:p-4 ${fundo}`}>
        <span className={`flex items-center gap-2 text-xs font-semibold ${cor}`}><Icon size={15}/>{t}</span>
        <p className={`mt-2 text-2xl font-bold tabular-nums ${cor}`}>{n}</p>
      </div>)}
    </div>

    {rotinasLocacao.valor.length > 0 && <CartaoTarefasLocacao titulo="Lembretes de Locação" tarefas={rotinasLocacao.valor} hoje={agora} href="/locacao?aba=resumo#tarefas-do-mes" vazio="" />}

    <NotificacoesPush/>

    {(rAvisos.data??[]).length>0 && <section className={`${CARD_CLASS} space-y-2 p-4`} aria-label="Notificações não lidas">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink"><Bell size={16}/> Novidades para você <span className="text-xs text-ink-muted">({rAvisos.data?.length})</span></h2>
      {(rAvisos.data??[]).map(n=><div key={n.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background p-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">{n.titulo}</p>
          <p className="truncate text-xs text-ink-muted">{n.mensagem}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link className="text-sm font-semibold text-brand underline underline-offset-2" href={`/demandas/${n.demanda_id}`}>Abrir</Link>
          <form action={marcarNotificacaoDemandaLida}>
            <input type="hidden" name="notificacao_id" value={n.id}/>
            <button type="submit" className="rounded-lg border border-border px-3 py-2 text-xs text-ink-muted">Marcar lida</button>
          </form>
        </div>
      </div>)}
    </section>}

    {gestor && <details className={`${CARD_CLASS} group/acoes p-3 sm:p-4`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-lg px-2 text-sm font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand">
        <Plus size={17}/> Ações de gestão
        <span className="ml-auto text-xs font-normal text-ink-muted">Criar · Voz · Recorrências · Categorias</span>
        <ChevronDown size={17} className="shrink-0 transition-transform group-open/acoes:rotate-180"/>
      </summary>
      <div className="mt-3 grid gap-2 border-t border-border pt-3">
    <details className="group rounded-lg border border-border bg-background/50">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand">
        <Mic size={16}/> Distribuir por voz
        <ChevronDown size={16} className="ml-auto text-ink-muted transition-transform group-open:rotate-180"/>
      </summary>
      <div className="border-t border-border p-3">
        <DitadoDemandas equipe={equipe.map(u=>({id:u.id,nome:u.nome}))} categorias={categoriasAtivas.map(c=>({id:c.id,nome:c.nome}))} iaAtiva={Boolean(process.env.OPENAI_API_KEY)}/>
      </div>
    </details>

    {gestor && <details className="group rounded-lg border border-border bg-background/50">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-semibold text-brand"><Plus size={16}/> Nova demanda
        <span className="ml-auto text-xs font-normal text-ink-muted">Abrir cadastro</span>
      </summary>
      <form action={criarDemanda} className="grid gap-4 border-t border-border p-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-ink-muted sm:col-span-2">O que precisa ser feito? *
          <input name="titulo" required minLength={4} maxLength={180} className={`${INPUT_CLASS} mt-1`} placeholder="Ex.: Solicitar matrícula atualizada do imóvel"/>
        </label>
        <label className="block text-xs font-medium text-ink-muted sm:col-span-2">Detalhes e orientações
          <textarea name="descricao" rows={3} maxLength={5000} className={`${INPUT_CLASS} mt-1`}
            placeholder="Inclua o resultado esperado e informações importantes"/>
        </label>
        <label className="block text-xs font-medium text-ink-muted">Responsável *
          <select name="responsavel_id" required defaultValue="" className={`${INPUT_CLASS} mt-1`}>
            <option value="" disabled>Selecione um colaborador</option>
            {equipe.map(u=><option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
        </label>
        <label className="block text-xs font-medium text-ink-muted">Categoria *
          <select name="categoria_id" required defaultValue="" className={`${INPUT_CLASS} mt-1`}>
            <option value="" disabled>Escolha uma categoria</option>
            {categoriasAtivas.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="block text-xs font-medium text-ink-muted">Prazo
          <input type="date" name="prazo" className={`${INPUT_CLASS} mt-1`}/>
        </label>
        <label className="block text-xs font-medium text-ink-muted">Prioridade
          <select name="prioridade" defaultValue="normal" className={`${INPUT_CLASS} mt-1`}>
            {Object.entries(PRIORIDADE).map(([value,label])=><option value={value} key={value}>{label}</option>)}
          </select>
        </label>
        <div className="flex items-end sm:justify-end">
          <button className={PRIMARY_BUTTON_CLASS} type="submit"><Plus size={16}/> Distribuir demanda</button>
        </div>
      </form>
      <p className="mx-3 mt-3 text-xs text-ink-muted">Para várias demandas, use o ditado e revise a prévia acima. Para uma atividade isolada, preencha este formulário.</p>
    </details>}

    {gestor && <details className="group rounded-lg border border-border bg-background/50">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-semibold text-brand">
        <Repeat2 size={18}/> Demandas recorrentes
        <span className="ml-auto text-xs font-normal text-ink-muted">{(rRotinas.data??[]).filter(r=>r.ativa).length} ativas · abrir configuração</span>
      </summary>
      <p className="mx-3 mt-3 text-xs leading-5 text-ink-muted">Crie uma atividade automática diária, semanal ou mensal. Cada ocorrência vira uma nova demanda com responsável, prazo, histórico e notificação.</p>
      <form action={criarRecorrenciaDemanda} className="m-3 grid gap-3 rounded-xl border border-border bg-background/40 p-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-ink-muted sm:col-span-2">Atividade recorrente *
          <input name="titulo" required minLength={4} maxLength={180} className={`${INPUT_CLASS} mt-1`} placeholder="Ex.: Conferir inadimplência do condomínio"/>
        </label>
        <label className="text-xs font-medium text-ink-muted sm:col-span-2">Instruções (opcional)
          <textarea name="descricao" rows={2} maxLength={5000} className={`${INPUT_CLASS} mt-1`}/>
        </label>
        <label className="text-xs font-medium text-ink-muted">Responsável *
          <select name="responsavel_id" required defaultValue="" className={`${INPUT_CLASS} mt-1`}>
            <option value="" disabled>Escolha um colaborador</option>
            {equipe.map(u=><option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Categoria *
          <select name="categoria_id" required defaultValue="" className={`${INPUT_CLASS} mt-1`}>
            <option value="" disabled>Escolha uma categoria</option>
            {categoriasAtivas.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Frequência *
          <select name="periodicidade" required defaultValue="semanal" className={`${INPUT_CLASS} mt-1`}>
            <option value="diaria">Todos os dias</option>
            <option value="semanal">Toda semana</option>
            <option value="mensal">Todo mês</option>
             <option value="mensal_primeiro_dia_util">Primeiro dia útil de cada mês</option>
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Primeira ocorrência *
          <input type="date" name="proxima_data" required min={agora} defaultValue={agora} className={`${INPUT_CLASS} mt-1`}/>
        </label>
        <label className="text-xs font-medium text-ink-muted">Prioridade
          <select name="prioridade" defaultValue="normal" className={`${INPUT_CLASS} mt-1`}>
            {Object.entries(PRIORIDADE).map(([value,label])=><option value={value} key={value}>{label}</option>)}
          </select>
        </label>
        <div className="sm:col-span-2">
          <button type="submit" className={PRIMARY_BUTTON_CLASS}><Plus size={16}/> Criar recorrência</button>
        </div>
      </form>
      <div className="m-3 space-y-2 border-l-2 border-brand/30 pl-2">
        {(rRotinas.data??[]).map(rotina=><div key={rotina.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">{rotina.titulo.replaceAll("{{mes_anterior}}","mês anterior")}</p>
            <p className="mt-1 text-xs text-ink-muted">{nomes.get(rotina.responsavel_id)??"Colaborador"} · {nomesCategoria.get(rotina.categoria_id??"")??"Sem categoria"} · {rotina.periodicidade==="mensal_primeiro_dia_util"?"Primeiro dia útil mensal":rotina.periodicidade} · Próxima: {fmt(rotina.proxima_data)}</p>
          </div>
          <form action={alternarRecorrenciaDemanda}>
            <input type="hidden" name="recorrencia_id" value={rotina.id}/>
            <input type="hidden" name="ativa" value={rotina.ativa?"false":"true"}/>
            <button className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-ink" type="submit">
              {rotina.ativa?<PauseCircle size={15}/>:<PlayCircle size={15}/>} {rotina.ativa?"Pausar":"Reativar"}
            </button>
          </form>
        </div>)}
        {!rRotinas.data?.length&&<p className="text-sm text-ink-muted">Nenhuma demanda recorrente cadastrada.</p>}
      </div>
    </details>}

    {gestor&&<details className="group rounded-lg border border-border bg-background/50">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-brand">
        <Tags size={18}/> Gerenciar categorias
        <span className="ml-auto text-xs font-normal text-ink-muted">{categoriasAtivas.length} ativas · adicionar ou arquivar</span>
      </summary>
      <p className="mx-3 mt-3 text-xs leading-5 text-ink-muted">Crie categorias para classificar demandas avulsas e recorrentes. Arquivar oculta a opção nos novos cadastros, sem apagar o histórico.</p>
      <form action={criarCategoriaDemanda} className="m-3 flex flex-col gap-2 sm:flex-row">
        <label className="flex-1 text-xs font-medium text-ink-muted">Nova categoria
          <input name="nome" minLength={2} maxLength={60} required className={`${INPUT_CLASS} mt-1`} placeholder="Ex.: Pós-venda, Financeiro, Jurídico"/>
        </label>
        <button type="submit" className={`${PRIMARY_BUTTON_CLASS} sm:self-end`}><Plus size={16}/> Adicionar</button>
      </form>
      <div className="m-3 grid gap-2 sm:grid-cols-2">
        {categorias.map(c=><div key={c.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-3">
          <span className="min-w-0 truncate text-sm font-medium text-ink">{c.nome}{!c.ativa&&<span className="ml-2 text-xs text-ink-muted">(arquivada)</span>}</span>
          <form action={alternarCategoriaDemanda}>
            <input type="hidden" name="categoria_id" value={c.id}/>
            <input type="hidden" name="ativa" value={c.ativa?"false":"true"}/>
            <button type="submit" className="shrink-0 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-ink">
              {c.ativa?"Arquivar":"Reativar"}
            </button>
          </form>
        </div>)}
      </div>
    </details>}


      </div>
    </details>}

    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">Acompanhamento</h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs text-ink-muted">{filtradas.length} exibidas · até 250 registros recentes</span>
          <Link href={"/demandas?" + new URLSearchParams({status:"concluida",modo, ...(gestor&&escopo==="minhas"?{escopo:"minhas"}:{})}).toString()} className="inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold text-brand hover:bg-background hover:underline">Ver concluídas ({contagens.concluidas})</Link>
          <div className="flex items-center rounded-lg border border-border bg-surface p-1" role="group" aria-label="Modo de visualização">
            <Link href={modoLink("kanban")} aria-current={modo==="kanban"?"page":undefined}
              className={"inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold "+(modo==="kanban"?"bg-brand text-white":"text-ink-muted hover:bg-background")}>
              <LayoutGrid size={15}/> Kanban
            </Link>
            <Link href={modoLink("lista")} aria-current={modo==="lista"?"page":undefined}
              className={"inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold "+(modo==="lista"?"bg-brand text-white":"text-ink-muted hover:bg-background")}>
              <List size={15}/> Lista
            </Link>
          </div>
        </div>
      </div>
      {/* Celular: filtros recolhidos liberam espaço para as demandas. */}
      <details className="group rounded-xl border border-border bg-surface lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 p-3 text-sm font-semibold text-ink">
          <span className="flex items-center gap-2"><SlidersHorizontal size={17}/> Buscar e filtrar</span>
          <span className="flex items-center gap-2 text-xs font-medium text-ink-muted">
            {[sp.q,statusValido,categoriaFiltro,prazoFiltro,gestor&&escopo==="minhas"?"minhas":""].filter(Boolean).length || "Sem"} filtros ativos
            <ChevronDown size={16} className="transition-transform group-open:rotate-180"/>
          </span>
        </summary>
        <div className="border-t border-border p-2"><form method="get" className="grid gap-3 p-2">
        <input type="hidden" name="modo" value={modo}/>
        <label className="text-xs font-medium text-ink-muted">Buscar
          <span className="relative block">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"/>
            <input name="q" defaultValue={sp.q??""} placeholder="Título, pessoa ou descrição" className={`${INPUT_CLASS} mt-1 pl-9`}/>
          </span>
        </label>
        <label className="text-xs font-medium text-ink-muted">Situação
          <select name="status" defaultValue={statusValido} className={`${INPUT_CLASS} mt-1`}>
            <option value="">Em aberto (padrão)</option>
            <option value="todas">Todas, inclusive concluídas</option>
            {Object.entries(LABEL).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Categoria
          <select name="categoria" defaultValue={categoriaFiltro} className={`${INPUT_CLASS} mt-1`}>
            <option value="">Todas</option>
            {categorias.map(c=><option key={c.id} value={c.id}>{c.nome}{c.ativa?"":" (arquivada)"}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Vencimento
          <select name="prazo" defaultValue={prazoFiltro} className={`${INPUT_CLASS} mt-1`}>
            <option value="">Todos os prazos</option>
            <option value="atrasadas">Vencidas</option>
            <option value="hoje">Vencem hoje</option>
            <option value="futuras">Próximas</option>
            <option value="sem_prazo">Sem prazo</option>
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Visualização
          <select name="escopo" defaultValue={escopo} className={`${INPUT_CLASS} mt-1`}>
            {gestor && <option value="todas">Equipe inteira</option>}
            <option value="minhas">Minhas demandas</option>
          </select>
        </label>
        <button type="submit" className={SECONDARY_BUTTON_CLASS}>Filtrar</button>
      </form></div>
      </details>
      <div className="hidden lg:block"><form method="get" className={`${CARD_CLASS} grid gap-3 p-3 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] sm:items-end`}>
        <input type="hidden" name="modo" value={modo}/>
        <label className="text-xs font-medium text-ink-muted">Buscar
          <span className="relative block">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"/>
            <input name="q" defaultValue={sp.q??""} placeholder="Título, pessoa ou descrição" className={`${INPUT_CLASS} mt-1 pl-9`}/>
          </span>
        </label>
        <label className="text-xs font-medium text-ink-muted">Situação
          <select name="status" defaultValue={statusValido} className={`${INPUT_CLASS} mt-1`}>
            <option value="">Todas</option>
            {Object.entries(LABEL).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Categoria
          <select name="categoria" defaultValue={categoriaFiltro} className={`${INPUT_CLASS} mt-1`}>
            <option value="">Todas</option>
            {categorias.map(c=><option key={c.id} value={c.id}>{c.nome}{c.ativa?"":" (arquivada)"}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Vencimento
          <select name="prazo" defaultValue={prazoFiltro} className={`${INPUT_CLASS} mt-1`}>
            <option value="">Todos os prazos</option>
            <option value="atrasadas">Vencidas</option>
            <option value="hoje">Vencem hoje</option>
            <option value="futuras">Próximas</option>
            <option value="sem_prazo">Sem prazo</option>
          </select>
        </label>
        <label className="text-xs font-medium text-ink-muted">Visualização
          <select name="escopo" defaultValue={escopo} className={`${INPUT_CLASS} mt-1`}>
            {gestor && <option value="todas">Equipe inteira</option>}
            <option value="minhas">Minhas demandas</option>
          </select>
        </label>
        <button type="submit" className={SECONDARY_BUTTON_CLASS}>Filtrar</button>
      </form></div>
      {filtradas.length>0&&(modo==="kanban"
        ?<>
          {/* Celular: um colaborador por vez, sem depender de rolagem lateral. */}
          <div aria-label="Demandas agrupadas por colaborador" className="space-y-3 lg:hidden">
            {colunas.map((coluna,indice)=>{
              const abertas=coluna.demandas.filter(d=>d.status!=="concluida").length;
              const vencidas=coluna.demandas.filter(d=>d.status!=="concluida"&&!!d.prazo&&d.prazo<agora).length;
              const iniciais=coluna.nome.split(" ").filter(Boolean).slice(0,2).map(x=>x[0]).join("").toLocaleUpperCase("pt-BR");
              return <details key={coluna.id} open={indice===0} className="group min-w-0 rounded-xl border border-border bg-surface shadow-sm">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 p-3 focus-visible:outline-2 focus-visible:outline-brand">
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-sm font-semibold text-brand">{iniciais||"?"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{coluna.nome}</span>
                    <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted">
                      <span>{abertas} em aberto</span>
                      {vencidas>0&&<span className="font-semibold text-rose-700">{vencidas} vencida{vencidas===1?"":"s"}</span>}
                    </span>
                  </span>
                  <span className="rounded-full bg-background px-2 py-1 text-xs font-semibold tabular-nums text-ink">{coluna.demandas.length}</span>
                  <ChevronDown aria-hidden="true" size={17} className="shrink-0 text-ink-muted transition-transform group-open:rotate-180"/>
                </summary>
                <div className="min-w-0 space-y-2 border-t border-border bg-background/50 p-2">
                  {coluna.demandas.map(d=>cartaoDemanda(d,true))}
                </div>
              </details>;
            })}
          </div>
          {/* Computador: preserva o quadro Kanban horizontal existente. */}
          <div aria-label="Kanban de demandas por colaborador" className="-mx-1 hidden overflow-x-auto px-1 pb-4 lg:block">
          <div className="flex w-max items-start gap-3">
            {colunas.map(coluna=>{
              const abertas=coluna.demandas.filter(d=>d.status!=="concluida").length;
              const vencidas=coluna.demandas.filter(d=>d.status!=="concluida"&&!!d.prazo&&d.prazo<agora).length;
              const iniciais=coluna.nome.split(" ").filter(Boolean).slice(0,2).map(x=>x[0]).join("").toLocaleUpperCase("pt-BR");
              return <section key={coluna.id} aria-label={"Demandas de "+coluna.nome}
                className="flex max-h-[75vh] w-[310px] shrink-0 flex-col rounded-xl border border-border bg-background/50 p-3 sm:w-[330px]">
                <div className="mb-3 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface font-semibold text-brand">
                      {iniciais||"?"}
                    </span>
                    <h3 title={coluna.nome} className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{coluna.nome}</h3>
                    <span className="rounded-full bg-surface px-2 py-1 text-xs font-semibold tabular-nums text-ink">
                      {coluna.demandas.length}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-3 pl-11 text-xs text-ink-muted">
                    <span>{abertas} em aberto</span>
                    {vencidas>0&&<span className="font-semibold text-rose-700">{vencidas} vencida{vencidas===1?"":"s"}</span>}
                  </div>
                </div>
                <div className="min-h-0 space-y-3 overflow-y-auto pr-1">
                  {coluna.demandas.map(d=>cartaoDemanda(d,true))}
                </div>
              </section>;
            })}
          </div>
          </div>
        </>
        :<div className="grid gap-3 lg:grid-cols-2">
          {filtradas.map(d=>cartaoDemanda(d,false))}
        </div>
      )}
      {!filtradas.length && <div className={`${CARD_CLASS} p-8 text-center`}>
        <ClipboardList size={25} className="mx-auto text-ink-muted"/>
        <h3 className="mt-2 font-semibold text-ink">Nenhuma demanda encontrada</h3>
        <p className="mt-1 text-sm text-ink-muted">Ajuste os filtros ou distribua uma nova atividade.</p>
      </div>}
    </section>
  </main>;
}
