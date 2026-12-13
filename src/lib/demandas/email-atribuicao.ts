import { createAdminClient } from "@/lib/supabase/admin";
import { enviarEmail } from "@/lib/email";
import { layoutEmailSacra, botaoEmailSacra, escaparHtmlEmail, EMAIL_SACRA } from "@/lib/email-layout-sacra";
import { demandaAindaPrecisaAviso } from "./aviso-atribuicao";
import { agruparAtribuicoesPorDestinatario, assuntoAtribuicoes } from "./email-atribuicao-grupos";

const SITE=process.env.NEXT_PUBLIC_SITE_URL||"https://vitral.sacraimoveis.com.br";

/** Uma mensagem por destinatário para todas as atribuições reservadas nesta leva. */
export async function enviarEmailsNovasDemandas(ids?:string[]):Promise<{enviados:number;falhas:number}>{
 const db=createAdminClient();
 const agora=new Date().toISOString();
 const {error:erroRecuperacao}=await db.from("demandas_email_pendentes")
   .update({situacao:"erro"}).eq("situacao","enviando").lt("proxima_tentativa",agora);
 if(erroRecuperacao)throw new Error("Não foi possível recuperar a fila de atribuições");
 let consulta=db.from("demandas_email_pendentes")
  .select("id,tenant_id,demanda_id,destinatario_id,tentativas")
  .in("situacao",["pendente","erro"]).lte("proxima_tentativa",agora)
  .lt("tentativas",6).order("criada_em",{ascending:true}).limit(100);
 if(ids?.length)consulta=consulta.in("demanda_id",ids);
 const {data:fila,error}=await consulta;
 if(error)throw new Error("Não foi possível consultar fila de atribuições");
 let enviados=0,falhas=0;
 for(const grupo of agruparAtribuicoesPorDestinatario(fila??[])){
  const reservados:typeof grupo=[];
  for(const item of grupo){
   const instante=new Date().toISOString();
   const {data:reserva,error:erroReserva}=await db.from("demandas_email_pendentes")
    .update({situacao:"enviando",tentativas:item.tentativas+1,
      proxima_tentativa:new Date(Date.now()+10*60*1000).toISOString()})
    .eq("id",item.id).in("situacao",["pendente","erro"])
    .lte("proxima_tentativa",instante).select("id").maybeSingle();
   if(erroReserva){falhas++;console.error("Reserva de aviso",item.id,erroReserva.message);continue;}
   if(reserva)reservados.push(item);
  }
  if(!reservados.length)continue;
  const paraEnviar:typeof grupo=[];
  const demandas:{id:string;titulo:string;descricao:string|null;prazo:string|null;prioridade:string}[]=[];
  try{
   const {data:usuario,error:erroUsuario}=await db.from("usuarios")
    .select("nome,email,ativo,tenant_id").eq("id",grupo[0].destinatario_id).single();
   if(erroUsuario||!usuario?.ativo||!usuario.email||usuario.tenant_id!==grupo[0].tenant_id)
    throw new Error("Destinatário indisponível");
   for(const item of reservados){
    const {data:demanda,error:erroDemanda}=await db.from("demandas")
     .select("id,titulo,descricao,prazo,prioridade,status,responsavel_id,tenant_id")
     .eq("id",item.demanda_id).is("excluida_em",null).maybeSingle();
    if(erroDemanda)throw new Error("Falha ao consultar demanda da fila");
    if(!demanda || demanda.tenant_id!==item.tenant_id || demanda.responsavel_id!==item.destinatario_id
      || !demandaAindaPrecisaAviso(demanda.status)){
     const motivo=demanda?.status==="concluida"?"Demanda concluída antes do aviso":"Demanda indisponível ou reatribuída";
     const {error:erroDispensa}=await db.from("demandas_email_pendentes")
      .update({situacao:"dispensado",ultimo_erro:motivo})
      .eq("id",item.id).eq("situacao","enviando");
     if(erroDispensa)throw new Error("Falha ao dispensar aviso obsoleto");
     continue;
    }
    demandas.push({id:demanda.id,titulo:demanda.titulo,descricao:demanda.descricao,
      prazo:demanda.prazo,prioridade:demanda.prioridade});
    paraEnviar.push(item);
   }
   if(!demandas.length)continue;
   const linhas=demandas.map(d=>{
    const prioridade=d.prioridade.toLowerCase();
    const cor=prioridade==="urgente"?"#A52828":prioridade==="alta"?"#A96215":EMAIL_SACRA.vinho;
    const prazo=d.prazo?.split("-").reverse().join("/")??"a definir";
    return '<li style="margin:0 0 12px;padding:14px;border:1px solid '+EMAIL_SACRA.borda+';border-radius:9px;list-style:none;">'+
      '<a href="'+SITE+'/demandas/'+encodeURIComponent(d.id)+'" style="font-size:16px;font-weight:700;color:'+EMAIL_SACRA.texto+';text-decoration:none">'+escaparHtmlEmail(d.titulo)+'</a>'+
      '<p style="font-size:12px;color:'+cor+';font-weight:700;margin:8px 0 0">Prioridade: '+escaparHtmlEmail(d.prioridade)+' · Prazo: '+escaparHtmlEmail(prazo)+'</p>'+
      (d.descricao?'<p style="font-size:12px;white-space:pre-wrap;margin:8px 0 0">'+escaparHtmlEmail(d.descricao.slice(0,400))+'</p>':"")+'</li>';
   }).join("");
   const plural=demandas.length>1;
   const corpo=layoutEmailSacra("Central de Demandas",plural?"Novas demandas atribuídas":"Nova demanda atribuída",
    '<p style="margin:0 0 16px">Olá, <strong>'+escaparHtmlEmail(usuario.nome)+'</strong>! '+
    (plural?"Você recebeu "+demandas.length+" novas demandas.":"Uma atividade foi atribuída a você.")+'</p>'+
    '<ul style="padding:0;margin:0 0 18px">'+linhas+'</ul>'+
    botaoEmailSacra("Abrir Central de Demandas",SITE+"/demandas")+
    '<p style="font-size:12px;color:'+EMAIL_SACRA.secundario+';margin:20px 0 0">Acompanhe e registre o andamento na Central de Demandas.</p>');
   await enviarEmail({destinatarios:[usuario.email],assunto:assuntoAtribuicoes(demandas),html:corpo});
   for(const item of paraEnviar){
    const {error:erroConfirmacao}=await db.from("demandas_email_pendentes")
     .update({situacao:"enviado",enviada_em:new Date().toISOString(),ultimo_erro:null})
     .eq("id",item.id).eq("situacao","enviando");
    if(erroConfirmacao)throw new Error("Falha ao confirmar aviso de demanda");
   }
   enviados++;
  }catch(e){
   falhas++;
   const msg=e instanceof Error?e.message:"Falha de envio";
   for(const item of reservados){
    const {error:erroFalha}=await db.from("demandas_email_pendentes")
     .update({situacao:"erro",ultimo_erro:msg.slice(0,180),
       proxima_tentativa:new Date(Date.now()+15*60*1000).toISOString()})
     .eq("id",item.id).eq("situacao","enviando");
    if(erroFalha)console.error("Falha ao registrar retry",item.id,erroFalha.message);
   }
   console.error("E-mail consolidado de demandas não enviado",grupo[0].destinatario_id,msg);
  }
 }
 return {enviados,falhas};
}
