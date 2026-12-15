import { ConfirmarCiclo } from "@/components/locacao/confirmar-ciclo";
import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { Wrench, Plus, ArrowLeft, ShieldCheck, ClipboardList } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual,GESTORES } from "@/lib/usuario-atual";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { BotaoEnviar } from "@/components/botao-enviar";
import { BotaoCopiarLink } from "@/components/botao-copiar-link";
import { CARD_CLASS,INPUT_CLASS,PRIMARY_BUTTON_CLASS,SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { hojeISO } from "@/lib/data-br";
import { obterAcompanhamentoLocacao,somarDiasISO } from "@/lib/inicio-v08";
import { dataISOValida, inicioSemana } from "@/lib/locacao-anuncios";
import { ROTULO_STATUS, type StatusVerificacao } from "@/lib/debitos/regras";
import { FLUXOS,CAMPOS,type TipoOperacao,type Operacao,campo,dataBR,moeda,situacaoSeguro,labelEtapa,tipoValido,uuidValido,textoComunicado,saldoDeclarado } from "@/lib/locacao/operacao";
import { QuadroOperacoes } from "./quadro";
import { AnexosOperacao } from "./anexos";
import { salvarOperacao,incluirOrcamento,situacaoOrcamento } from "./actions";
const BASE="/locacao/operacao";
const href=(tipo:string,extra="")=>BASE+"?aba="+tipo+extra;
type Contrato={id:string;numero:string|null;ativo:boolean;aluguel_valor:number|null;garantia_locaticia:string|null;caucao_valor_centavos:number|null;imoveis:{endereco:string|null}|null;locatario:{nome:string|null}|null;locador:{nome:string|null}|null};
type Anuncio={id:string;imovel:string;proprietario:string};
type Ficha={id:string;proprietario_nome:string|null;imovel_referencia:string|null};
const nomeContrato=(c:Contrato)=>c.imoveis?.endereco||"Contrato "+c.numero;
function Campo({rotulo,children}:{rotulo:string;children:React.ReactNode}) {return <label className="block min-w-0 space-y-1"><span className="block text-xs font-semibold text-ink-muted">{rotulo}</span>{children}</label>;}
function FormRegistro({tipo,o,contratos,anuncios,ficha,contrato,referencia,hoje}:{tipo:TipoOperacao;o?:Operacao;contratos:Contrato[];anuncios:Anuncio[];ficha?:Ficha;contrato?:Contrato;referencia?:string;hoje:string}){
 const temAnuncio=["captacao","nova_locacao","portal"].includes(tipo);
 const dados=o?.dados??{};
 return <form action={salvarOperacao} className="space-y-4">
  <input type="hidden" name="tipo" value={tipo}/>{o&&<><input type="hidden" name="id" value={o.id}/><input type="hidden" name="versao" value={o.atualizado_em}/></>}{ficha&&!o&&<input type="hidden" name="ficha_proprietario_id" value={ficha.id}/>}
  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
   <Campo rotulo="Título"><input className={INPUT_CLASS} name="titulo" required maxLength={240} defaultValue={o?.titulo??(ficha?"Captação — "+(ficha.proprietario_nome??"Proprietário"):contrato?(tipo==="reajuste"?"Reajuste":tipo==="renovacao"?"Renovação":tipo==="seguro"?"Seguro incêndio":"Solicitação")+" — "+nomeContrato(contrato):"")}/></Campo>
   {o?<Campo rotulo="Imóvel / contrato"><div className="min-h-11 rounded-lg border border-border p-2 text-sm">{o.imovel_ref||"Não vinculado"}{o.contrato_id&&<Link href={"/locacao/"+o.contrato_id} className="ml-2 text-brand hover:underline">Abrir contrato</Link>}</div></Campo>:<>
    <Campo rotulo="Contrato"><select className={INPUT_CLASS} name="contrato_id" defaultValue={contrato?.id??""} required={!temAnuncio}><option value="">Selecionar</option>{contratos.map(c=><option key={c.id} value={c.id}>{nomeContrato(c)} · {c.locatario?.nome||"Sem locatário"}{c.ativo?"":" (encerrado)"}</option>)}</select></Campo>
    {temAnuncio&&<Campo rotulo="Referência do imóvel (sem contrato)"><input className={INPUT_CLASS} name="imovel_ref" maxLength={500} defaultValue={ficha?.imovel_referencia??""}/></Campo>}
   </>}
   {temAnuncio&&<Campo rotulo="Anúncio vinculado"><select className={INPUT_CLASS} name="anuncio_id" defaultValue={o?.anuncio_id??""} required={tipo==="portal"}><option value="">Selecionar</option>{anuncios.map(a=><option value={a.id} key={a.id}>{a.imovel}</option>)}</select></Campo>}
   <Campo rotulo="Etapa"><select className={INPUT_CLASS} name="estado" defaultValue={o?.estado??FLUXOS[tipo].etapas[0][0]}>{FLUXOS[tipo].etapas.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Campo>
   <Campo rotulo="Prioridade"><select className={INPUT_CLASS} name="prioridade" defaultValue={o?.prioridade??"normal"}><option value="normal">Normal</option><option value="alta">Alta</option><option value="urgente">Urgente</option></select></Campo>
   <Campo rotulo="Responsável interno"><input className={INPUT_CLASS} name="responsavel" maxLength={160} defaultValue={o?.responsavel}/></Campo>
   <Campo rotulo={tipo==="seguro"?"Início da apólice":tipo==="portal"?"Semana de referência (segunda-feira)":tipo==="reajuste"?"Data do reajuste":tipo==="renovacao"?"Fim da vigência atual":"Data de registro"}><input className={INPUT_CLASS} type="date" name="referencia" defaultValue={o?o.referencia??"":referencia??(["seguro","reajuste","renovacao"].includes(tipo)?"":tipo==="portal"?inicioSemana(hoje):hoje)} required={["portal","reajuste","renovacao"].includes(tipo)}/></Campo>
   <Campo rotulo={tipo==="seguro"?"Vencimento da apólice":"Prazo de acompanhamento"}><input className={INPUT_CLASS} name="prazo" type="date" defaultValue={o?.prazo??""}/></Campo>
   {CAMPOS[tipo].map(f=><Campo key={f.chave} rotulo={f.label}><input className={INPUT_CLASS} name={f.chave} type={f.tipo??"text"} min={f.tipo==="number"?0:undefined} step={f.tipo==="number"?1:undefined} maxLength={1000} defaultValue={o?campo(dados,f.chave):f.chave==="proprietario"?ficha?.proprietario_nome??"":f.chave==="base"&&contrato?.aluguel_valor!=null?String(contrato.aluguel_valor):""}/></Campo>)}
  </div>
  <Campo rotulo={tipo==="manutencao"?"Descrição da solicitação / providências":tipo==="ocorrencia"?"Relato e providências":"Observações e evidências"}><textarea className={INPUT_CLASS} rows={4} name="descricao" maxLength={6000} defaultValue={o?.descricao}/></Campo>
  {tipo==="renovacao"&&<p className="text-xs text-ink-muted">Ao salvar como Renovado, a nova data final substituirá a vigência anterior. O aniversário do reajuste será mantido.</p>}
  {tipo==="reajuste"&&<p className="text-xs text-ink-muted">O sistema calcula a proposta em centavos com o percentual conferido. Nenhum aluguel é modificado automaticamente.</p>}
  {tipo==="portal"&&<p className="text-xs text-ink-muted">Métricas manuais por portal e semana; os totais oficiais do feedback semanal continuam na área de anúncios.</p>}
  <BotaoEnviar className={PRIMARY_BUTTON_CLASS}>Salvar registro</BotaoEnviar>
 </form>;
}
export default async function OperacaoPage({searchParams}:{searchParams:Promise<{aba?:string;id?:string;novo?:string;contrato?:string;ficha?:string;data?:string;q?:string}>}){
 const sp=await searchParams;
 const {user,usuario}=await getUsuarioAtual();if(!user||!usuario?.ativo||!usuario.tenant_id)redirect("/");
 const db=await createClient(),tenant=usuario.tenant_id,gestor=GESTORES.includes(usuario.nivel_acesso);
 const permissoes=await getPermissoesUsuario(db,user.id,usuario.nivel_acesso);
 if(!permissoes.temLocacao||permissoes.ehCorretor||permissoes.ehSocialMedia)redirect("/");
 const tipo=tipoValido(sp.aba)?sp.aba:sp.aba==="conferencia"?"conferencia":"manutencao";
 if(tipo==="captacao"&&!gestor)notFound();
 const hoje=hojeISO(),contratoFiltro=sp.contrato&&uuidValido(sp.contrato)?sp.contrato:"";
 const [resp,contratosResp,anunciosResp,editResp]=await Promise.all([
  tipo==="conferencia"?Promise.resolve({data:[],error:null}):db.from("locacao_operacoes").select("*").eq("tenant_id",tenant).eq("tipo",tipo).order("atualizado_em",{ascending:false}).limit(1000),
  db.from("contratos_locacao").select("id,numero,ativo,aluguel_valor,garantia_locaticia,caucao_valor_centavos,imoveis(endereco),locatario:clientes!contratos_locacao_locatario_id_fkey(nome),locador:clientes!contratos_locacao_locador_id_fkey(nome)").eq("tenant_id",tenant).order("numero").limit(1000),
  db.from("locacao_anuncios").select("id,imovel,proprietario").eq("tenant_id",tenant).order("imovel").limit(1000),
  db.rpc("usuario_pode_editar")
 ]);
 const contratoRows:Contrato[]=contratosResp.data??[],anuncios:Anuncio[]=anunciosResp.data??[],itens:Operacao[]=resp.data??[];
 const carregarErro=!!(resp.error||contratosResp.error||anunciosResp.error),editar=!!editResp.data&&!carregarErro;
 const contrato=contratoRows.find(c=>c.id===contratoFiltro);
 const op=sp.id&&uuidValido(sp.id)?itens.find(o=>o.id===sp.id):undefined;
 if(sp.id&&!op&&!carregarErro)notFound();
 const filtro=(sp.q??"").slice(0,150).toLocaleLowerCase("pt-BR");
 const filtrados=itens.filter(o=>(!contratoFiltro||o.contrato_id===contratoFiltro)&&(!filtro||[o.titulo,o.imovel_ref,o.responsavel,o.descricao].some(s=>s.toLocaleLowerCase("pt-BR").includes(filtro))));
 const fichaResp=tipo==="captacao"&&gestor?await db.from("fichas_cadastrais_proprietarios").select("id,proprietario_nome,imovel_referencia").eq("tenant_id",tenant).eq("status","recebida").limit(1000):null;
 const fichas:Ficha[]=fichaResp?.data??[];
 const ficha=fichas.find(f=>f.id===sp.ficha);
 const pauta=(tipo==="reajuste"||tipo==="renovacao")&&!op?await obterAcompanhamentoLocacao(db,tenant,hoje):null;
 const agenda=pauta?(tipo==="reajuste"?[...pauta.reajustes,...pauta.proximosReajustes]:[...pauta.renovacoes,...pauta.vencidos]):[];
 const pendentes=agenda.filter(a=>!itens.some(o=>o.contrato_id===a.id&&o.referencia===a.data));
 const voltar=href(tipo)+(contratoFiltro?"&contrato="+contratoFiltro:"");
 return <div className="w-full min-w-0 space-y-4">
  <Link href="/locacao?aba=resumo" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand"><ArrowLeft size={16}/> Locação</Link>
  <CabecalhoPagina destaque titulo="Operação de locação" descricao="Acompanhe os processos, prazos e pendências da carteira."/>
  <nav aria-label="Operação de locação" className="flex gap-1 overflow-x-auto border-b border-border pb-1">{(Object.keys(FLUXOS) as TipoOperacao[]).filter(t=>t!=="captacao"||gestor).map(t=><Link key={t} href={href(t)} aria-current={tipo===t?"page":undefined} className={"min-h-11 shrink-0 rounded-t-lg px-3 py-3 text-sm font-semibold "+(tipo===t?"border-b-2 border-brand bg-brand-soft text-brand":"text-ink-muted hover:text-brand")}>{FLUXOS[t].rotulo}</Link>)}<Link href={href("conferencia")} aria-current={tipo==="conferencia"?"page":undefined} className={"min-h-11 shrink-0 rounded-t-lg px-3 py-3 text-sm font-semibold "+(tipo==="conferencia"?"border-b-2 border-brand bg-brand-soft text-brand":"text-ink-muted")}>Conferências</Link></nav>
  {carregarErro?<p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">Não foi possível carregar os registros. Atualize a página.</p>:tipo==="conferencia"?<Conferencias tenant={tenant} contratos={contratoRows}/>:op?<Detalhe tipo={tipo} o={op} editar={editar} contratos={contratoRows} anuncios={anuncios} hoje={hoje}/>:<>
    <section className={CARD_CLASS+" flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-t-brand p-4"}>
     <div><h2 className="flex items-center gap-2 text-lg font-bold text-ink">{tipo==="manutencao"?<Wrench size={20} className="text-brand"/>:tipo==="seguro"?<ShieldCheck size={20} className="text-brand"/>:<ClipboardList size={20} className="text-brand"/>}{FLUXOS[tipo].rotulo}</h2><p className="mt-1 text-xs text-ink-muted">{filtrados.length} registros{contrato? " · "+nomeContrato(contrato):""}</p></div>
     {editar&&<Link href={voltar+"&novo=1"} className={PRIMARY_BUTTON_CLASS}><Plus size={17}/> Novo registro</Link>}
    </section>
    {sp.novo&&editar&&<section className={CARD_CLASS+" space-y-4 p-4"}><div className="flex items-center justify-between"><h2 className="font-bold text-ink">Novo registro</h2><Link href={voltar} className="text-sm font-semibold text-brand">Fechar</Link></div><FormRegistro tipo={tipo} contratos={contratoRows} anuncios={anuncios} contrato={contrato} ficha={ficha} referencia={sp.data&&dataISOValida(sp.data)?sp.data:undefined} hoje={hoje}/></section>}
    {!sp.novo&&tipo==="seguro"&&<section className={CARD_CLASS+" border-t-[3px] border-t-amber-600 p-4"}><h2 className="font-semibold text-ink">Cobertura a conferir</h2><p className="mt-1 text-xs text-ink-muted">A situação reflete somente apólices registradas, não comprova que imóveis sem cadastro estejam sem seguro.</p><div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{contratoRows.filter(c=>c.ativo).map(c=>{const seguros=itens.filter(o=>o.contrato_id===c.id&&o.estado==="vigente").sort((a,b)=>(b.prazo??"").localeCompare(a.prazo??""));const ap=seguros[0];const sit=ap?situacaoSeguro(ap.referencia,ap.prazo,hoje,somarDiasISO(hoje,30)):"Sem apólice cadastrada";return <Link key={c.id} href={ap?href(tipo,"&id="+ap.id):href(tipo,"&novo=1&contrato="+c.id)} className="block rounded-lg border border-border p-3 text-sm hover:border-brand"><span className="block font-semibold">{nomeContrato(c)}</span><span className={"text-xs "+(sit==="Vigente"?"text-emerald-700":"text-amber-800")}>{sit}{ap?.prazo?" · "+dataBR(ap.prazo):""}</span></Link>;})}</div></section>}
    {!sp.novo&&pauta&&<section className={CARD_CLASS+" border-t-[3px] border-t-amber-600 p-4"}><h2 className="font-semibold">Agenda contratual · {pauta.error?"Indisponível":pendentes.length+" a acompanhar"}</h2><p className="mt-1 text-xs text-ink-muted">Datas calculadas a partir das vigências cadastradas. Confira o documento original antes de comunicar.</p>{pendentes.length>0&&<div className="mt-3 grid gap-2 md:grid-cols-2">{pendentes.map(a=><div key={a.id+a.data}><Link href={href(tipo,"&novo=1&contrato="+a.id+"&data="+a.data)} className="rounded-lg border border-border p-3 text-sm hover:border-brand"><span className="block font-semibold">{a.titulo}</span><span className="text-xs text-ink-muted">{dataBR(a.data)} · Preparar acompanhamento</span></Link>{editar&&<ConfirmarCiclo item={a} renovacao={tipo==="renovacao"}/>}</div>)}</div>}<Link href="/locacao?aba=agenda" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand">Conferir vigências e agenda completa</Link></section>}
    {!sp.novo&&tipo==="captacao"&&<section className={CARD_CLASS+" p-4"}><h2 className="font-semibold">Fichas recebidas ainda sem captação</h2>{fichaResp?.error?<p className="text-sm text-ink-muted">Não foi possível consultar fichas.</p>:<div className="mt-2 divide-y divide-border">{fichas.filter(f=>!itens.some(o=>o.ficha_proprietario_id===f.id)).map(f=><Link className="block py-3 text-sm font-semibold text-brand" href={href(tipo,"&novo=1&ficha="+f.id)} key={f.id}>{f.proprietario_nome} · {f.imovel_referencia||"Referência a conferir"} →</Link>)}</div>}<Link className="inline-flex min-h-11 items-center text-sm font-semibold text-brand" href="/locacao/ficha-proprietario">Ver fichas de proprietários</Link></section>}
    <form method="get" className="flex flex-wrap items-end gap-2"><input type="hidden" name="aba" value={tipo}/><div className="min-w-48 flex-1"><Campo rotulo="Buscar registro"><input name="q" className={INPUT_CLASS} defaultValue={sp.q??""} placeholder="Imóvel, título ou responsável"/></Campo></div><div className="min-w-48 flex-1"><Campo rotulo="Filtrar por contrato"><select className={INPUT_CLASS} name="contrato" defaultValue={contratoFiltro}><option value="">Todos os contratos</option>{contratoRows.map(c=><option key={c.id} value={c.id}>{nomeContrato(c)}</option>)}</select></Campo></div><button className={SECONDARY_BUTTON_CLASS}>Filtrar</button><Link href={href(tipo)} className={SECONDARY_BUTTON_CLASS}>Limpar</Link></form>
    {(itens.length===1000||contratoRows.length===1000)&&<p role="alert" className="text-xs text-amber-800">A consulta atingiu o limite de 1.000 registros; refine a consulta antes de tomar decisões.</p>}
    <QuadroOperacoes tipo={tipo} itens={filtrados} editar={editar} hoje={hoje}/>
    {tipo==="ocorrencia"&&<Historico tenant={tenant} contrato={contratoFiltro}/>}
  </>}
 </div>;
}
async function Detalhe({tipo,o,editar,contratos,anuncios,hoje}:{tipo:TipoOperacao;o:Operacao;editar:boolean;contratos:Contrato[];anuncios:Anuncio[];hoje:string}){
 const db=await createClient(),prefixo=o.tenant_id+"/"+o.id;
 const [eventos,orcamentos,arquivos]=await Promise.all([db.from("locacao_operacao_eventos").select("*").eq("operacao_id",o.id).order("criado_em",{ascending:false}).limit(100),tipo==="manutencao"?db.from("locacao_manutencao_orcamentos").select("*").eq("operacao_id",o.id).order("criado_em",{ascending:false}):Promise.resolve({data:[],error:null}),db.storage.from("locacao-operacao-anexos").list(prefixo,{limit:100})]);
 const msg=textoComunicado(o);
 return <div className="space-y-4">
  <Link href={href(tipo)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand"><ArrowLeft size={16}/> Voltar ao quadro</Link>
  <section className={CARD_CLASS+" border-t-[3px] border-t-brand p-4"}><header className="mb-4"><h2 className="text-lg font-bold">{o.titulo}</h2><p className="text-sm text-ink-muted">{o.imovel_ref} · {labelEtapa(tipo,o.estado)}</p>{tipo==="renovacao"&&o.estado==="concluido"&&campo(o.dados,"novo_fim")&&<p>Renovado até {dataBR(campo(o.dados,"novo_fim"))}</p>}{o.contrato_id&&<Link href={"/locacao/"+o.contrato_id} className="text-sm font-semibold text-brand">Abrir contrato</Link>}</header>{editar&&!(tipo==="renovacao"&&o.estado==="concluido")?<FormRegistro tipo={tipo} o={o} contratos={contratos} anuncios={anuncios} hoje={hoje}/>:<div className="space-y-2 text-sm"><p className="whitespace-pre-wrap">{o.descricao}</p><p>Responsável: {o.responsavel||"—"} · Prazo: {dataBR(o.prazo)}</p>{CAMPOS[tipo].map(f=><p key={f.chave}>{f.label}: {campo(o.dados,f.chave)||"—"}</p>)}</div>}</section>
  {msg&&<section className={CARD_CLASS+" space-y-3 border-t-[3px] border-t-emerald-600 p-4"}><h2 className="font-bold">Rascunho para revisão</h2>{tipo==="reajuste"&&<div className="grid grid-cols-2 gap-3 rounded-lg bg-background p-3"><div><p className="text-xs text-ink-muted">Aluguel base</p><p className="font-bold">{moeda(Number(campo(o.dados,"base_centavos")))}</p></div><div><p className="text-xs text-ink-muted">Novo aluguel proposto</p><p className="font-bold text-emerald-700">{moeda(Number(campo(o.dados,"novo_centavos")))}</p></div></div>}<p className="whitespace-pre-wrap text-sm">{msg}</p><BotaoCopiarLink texto={msg} rotulo="Copiar rascunho"/><p className="text-xs text-ink-muted">Revise os dados antes de comunicar. O sistema não envia a mensagem nem altera o contrato.</p></section>}
  <div className="grid gap-4 xl:grid-cols-2">
   {tipo==="manutencao"&&<section className={CARD_CLASS+" space-y-3 border-t-[3px] border-t-amber-600 p-4"}><h2 className="font-semibold">Orçamentos</h2>{orcamentos.error?<p role="alert">Não foi possível carregar os orçamentos.</p>:<div className="divide-y divide-border">{(orcamentos.data??[]).map(q=><div className="py-3" key={q.id}><p className="font-semibold">{q.prestador} · {moeda(q.valor_centavos)}</p><p className="text-xs text-ink-muted">{q.observacoes||"Sem observações"} · {q.status}</p>{editar&&<form action={situacaoOrcamento} className="mt-2 flex gap-2"><input type="hidden" name="id" value={q.id}/><select className={INPUT_CLASS} name="status" defaultValue={q.status}><option value="recebido">Recebido</option><option value="aprovado">Aprovado</option><option value="recusado">Recusado</option></select><BotaoEnviar className={SECONDARY_BUTTON_CLASS}>Salvar</BotaoEnviar></form>}</div>)}</div>}{editar&&<form action={incluirOrcamento} className="space-y-2 border-t border-border pt-3"><input type="hidden" name="operacao_id" value={o.id}/><Campo rotulo="Prestador"><input className={INPUT_CLASS} name="prestador" required maxLength={240}/></Campo><Campo rotulo="Valor (R$)"><input className={INPUT_CLASS} name="valor" type="number" min="0" step="0.01" required/></Campo><Campo rotulo="Observações / condições"><textarea className={INPUT_CLASS} name="observacoes" rows={2} maxLength={4000}/></Campo><BotaoEnviar className={PRIMARY_BUTTON_CLASS}>Registrar orçamento</BotaoEnviar></form>}</section>}
   <section className={CARD_CLASS+" space-y-3 p-4"}><h2 className="font-semibold">Anexos privados</h2>{arquivos.error?<p role="alert" className="text-sm text-ink-muted">Não foi possível listar os anexos.</p>:<AnexosOperacao prefixo={prefixo} arquivos={(arquivos.data??[]).filter(a=>a.id).map(a=>a.name)} editar={editar}/>}</section>
   <section className={CARD_CLASS+" space-y-3 p-4"}><h2 className="font-semibold">Histórico de alterações</h2>{eventos.error?<p role="alert">Histórico indisponível.</p>:<ul className="divide-y divide-border">{(eventos.data??[]).map(e=><li key={e.id} className="py-2 text-sm"><p className="font-semibold">{e.acao}{e.estado_novo?" · "+labelEtapa(tipo,e.estado_novo):""}</p><p className="text-xs text-ink-muted">{new Date(e.criado_em).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})}</p></li>)}</ul>}</section>
  </div>
 </div>;
}
async function Historico({tenant,contrato}:{tenant:string;contrato:string}){
 const db=await createClient();
 const q=db.from("locacao_operacoes").select("id,tipo,titulo,imovel_ref,estado,atualizado_em").eq("tenant_id",tenant).order("atualizado_em",{ascending:false}).limit(100);
 const r=await (contrato?q.eq("contrato_id",contrato):q);
 return <section className={CARD_CLASS+" p-4"}><h2 className="font-semibold">Últimas atividades da operação</h2>{r.error?<p role="alert">Histórico indisponível.</p>:<ul className="mt-2 divide-y divide-border">{(r.data??[]).map(o=><li key={o.id}><Link href={href(o.tipo,"&id="+o.id)} className="block py-3 text-sm"><span className="font-semibold">{o.titulo}</span><span className="block text-xs text-ink-muted">{o.imovel_ref} · {labelEtapa(o.tipo,o.estado)} · {dataBR(o.atualizado_em)}</span></Link></li>)}</ul>}</section>;
}
async function Conferencias({tenant,contratos}:{tenant:string;contratos:Contrato[]}){
 const db=await createClient();
 const [contas,movs,verificacoes]=await Promise.all([db.from("contas_locacao").select("id,contrato_id,tipo,status,vencimento,valor").eq("status","pendente").order("vencimento").limit(1000),db.from("caucao_movimentacoes").select("id,contrato_id,tipo,situacao,valor_centavos").eq("tenant_id",tenant).limit(1000),db.from("debitos_verificacoes").select("id,contrato_id,tipo,status,competencia").eq("tenant_id",tenant).eq("competencia",hojeISO().slice(0,7)+"-01").limit(1000)]);
 const ids=new Set(contratos.map(c=>c.id)),pendentes=(contas.data??[]).filter(c=>ids.has(c.contrato_id)),caucoes=contratos.filter(c=>c.garantia_locaticia==="Caução");
 const saldos=new Map(caucoes.map(c=>[c.id,saldoDeclarado((movs.data??[]).filter(m=>m.contrato_id===c.id))]));
 
 return <div className="grid gap-4 xl:grid-cols-2">
  {(contas.data?.length===1000||movs.data?.length===1000||verificacoes.data?.length===1000)&&<p role="alert" className="text-sm text-amber-800 xl:col-span-2">Consulta limitada a 1.000 registros. Confira os relatórios completos antes de decidir.</p>}
  <section className={CARD_CLASS+" border-t-[3px] border-t-rose-600 p-4"}><h2 className="font-bold">Débitos e encargos pendentes</h2><p className="my-2 text-xs text-ink-muted">Contas cadastradas na carteira; não representa todos os débitos do imóvel. Valores não registrados não são tratados como zero.</p>{contas.error?<p role="alert">Consulta indisponível.</p>:<div className="divide-y divide-border">{pendentes.map(a=><Link key={a.id} href={"/locacao/"+a.contrato_id+"#contas-contrato"} className="flex justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{nomeContrato(contratos.find(c=>c.id===a.contrato_id)!)}</p><p className="text-xs text-ink-muted">{a.tipo} · {dataBR(a.vencimento)}</p></div><span className="shrink-0 font-medium">{a.valor==null?"Valor a conferir":moeda(Math.round(a.valor*100))}</span></Link>)}{!pendentes.length&&<p className="text-sm text-ink-muted">Nenhuma conta pendente localizada.</p>}</div>}<div className="mt-4 border-t border-border pt-3"><h3 className="font-semibold text-sm">Conferências de condomínio e IPTU deste mês</h3>{verificacoes.error?<p className="text-xs text-ink-muted">Conferência indisponível ou restrita ao seu acesso.</p>:<div className="mt-2 flex flex-wrap gap-2">{Object.entries((verificacoes.data??[]).reduce<Record<string,number>>((acc,v)=>{acc[v.status]=(acc[v.status]??0)+1;return acc;},{})).map(([status,n])=><span key={status} className="rounded-full bg-background px-3 py-1 text-xs font-medium">{ROTULO_STATUS[status as StatusVerificacao]??status.replaceAll("_"," ")}: {n}</span>)}{!verificacoes.data?.length&&<p className="text-xs text-ink-muted">Nenhuma conferência cadastrada no mês.</p>}</div>}</div><Link href="/locacao/debitos" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand">Abrir controle de débitos</Link></section>
  <section className={CARD_CLASS+" border-t-[3px] border-t-emerald-600 p-4"}><h2 className="font-bold">Garantias e cauções a conferir</h2><p className="my-2 text-xs text-ink-muted">Valor contratual não é comprovante de depósito. Consulte as movimentações antes de devolver valores.</p>{movs.error?<p role="alert">Movimentações indisponíveis.</p>:<div className="divide-y divide-border">{caucoes.filter(c=>!c.ativo||!c.caucao_valor_centavos||saldos.get(c.id)==null||Number(saldos.get(c.id))<0).map(c=><Link key={c.id} href={"/locacao/caucoes/"+c.id} className="flex justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{nomeContrato(c)}</p><p className="text-xs text-amber-800">{!c.ativo?"Encerrado — conferir devolução":!c.caucao_valor_centavos?"Valor contratual ausente":saldos.get(c.id)==null?"Sem movimentações cadastradas":"Saldo declarado negativo"}</p></div><span className="shrink-0 text-right text-xs font-medium">Contrato: {c.caucao_valor_centavos==null?"—":moeda(c.caucao_valor_centavos)}<span className="block text-ink-muted">Saldo declarado: {saldos.get(c.id)==null?"não informado":moeda(saldos.get(c.id)!)}</span></span></Link>)}</div>}<Link href="/locacao/caucoes" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand">Abrir garantias e movimentações</Link></section>
  <section className={CARD_CLASS+" p-4 xl:col-span-2"}><h2 className="font-semibold">Contratos ativos sem garantia informada</h2><div className="mt-2 grid gap-2 md:grid-cols-2">{contratos.filter(c=>c.ativo&&!c.garantia_locaticia).map(c=><Link className="rounded-lg border border-border p-3 text-sm font-semibold text-brand" key={c.id} href={"/locacao/"+c.id+"#dados-contrato"}>{nomeContrato(c)}</Link>)}</div></section>
 </div>;
}
