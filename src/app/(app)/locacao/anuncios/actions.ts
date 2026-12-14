"use server";
import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/usuario-atual";
import { createClient } from "@/lib/supabase/server";
import { avisar, checar } from "@/lib/aviso";
import { dataISOValida, inicioSemana, lerContagem, lerValorCentavos, STATUS_ANUNCIO } from "@/lib/locacao-anuncios";

const texto=(form:FormData,nome:string)=>String(form.get(nome)??"").trim();
const uuid=(s:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
async function contexto() {
  const sessao=await exigirUsuario();
  if(!sessao) return null;
  const db=await createClient();
  const [{data:categoria},{data:podeEditar}]=await Promise.all([db.rpc("usuario_tem_categoria",{p_categoria:"locacao"}),db.rpc("usuario_pode_editar")]);
  if(!categoria || !podeEditar) { await avisar("erro","Você não tem permissão para editar anúncios de locação."); return null; }
  return {db,tenant:sessao.tenantId,usuario:sessao.user.id};
}
export async function salvarAnuncio(form:FormData) {
  const c=await contexto(); if(!c)return;
  const id=texto(form,"id"), imovel=texto(form,"imovel"), proprietario=texto(form,"proprietario"), publicado_em=texto(form,"publicado_em"), status=texto(form,"status"), portais=texto(form,"portais"), observacoes=texto(form,"observacoes"), valor_centavos=lerValorCentavos(form.get("valor"));
  if((id&&!uuid(id))||!imovel||imovel.length>240||!proprietario||proprietario.length>160||!dataISOValida(publicado_em)||!STATUS_ANUNCIO.some(s=>s===status)||portais.length>1000||observacoes.length>4000||valor_centavos===undefined) {await avisar("erro","Confira os campos do anúncio.");return;}
  const dados={imovel,proprietario,publicado_em,status,portais,observacoes,valor_centavos,atualizado_em:new Date().toISOString()};
  const op=id?c.db.from("locacao_anuncios").update(dados).eq("id",id).eq("tenant_id",c.tenant).select("id").single():c.db.from("locacao_anuncios").insert({...dados,tenant_id:c.tenant,criado_por:c.usuario}).select("id").single();
  if(!(await checar(op,"salvar anúncio")))return;
  await avisar("sucesso","Anúncio salvo."); revalidatePath("/locacao/anuncios");
}
export async function salvarSemana(form:FormData) {
  const c=await contexto(); if(!c)return;
  const anuncio_id=texto(form,"anuncio_id"), semana_inicio=texto(form,"semana_inicio"), percepcoes=texto(form,"percepcoes"), proximos_passos=texto(form,"proximos_passos");
  const visualizacoes=lerContagem(form.get("visualizacoes"),true), contatos=lerContagem(form.get("contatos")), visitas_agendadas=lerContagem(form.get("visitas_agendadas")), visitas_realizadas=lerContagem(form.get("visitas_realizadas")), propostas=lerContagem(form.get("propostas"));
  if(!uuid(anuncio_id)||!dataISOValida(semana_inicio)||inicioSemana(semana_inicio)!==semana_inicio||percepcoes.length>4000||proximos_passos.length>4000||visualizacoes===undefined||contatos==null||visitas_agendadas==null||visitas_realizadas==null||propostas==null){await avisar("erro","Informe as métricas da semana e confira os campos.");return;}
  const {data:anuncio,error:erroAnuncio}=await c.db.from("locacao_anuncios").select("id").eq("id",anuncio_id).eq("tenant_id",c.tenant).single();
  if(erroAnuncio||!anuncio){await avisar("erro","Anúncio não encontrado ou sem acesso.");return;}
  const {data:anterior,error}=await c.db.from("locacao_anuncios_semanas").select("id").eq("tenant_id",c.tenant).eq("anuncio_id",anuncio_id).eq("semana_inicio",semana_inicio).maybeSingle();
  if(error){await avisar("erro","Não foi possível conferir o registro existente.");return;}
  const dados={visualizacoes,contatos,visitas_agendadas,visitas_realizadas,propostas,percepcoes,proximos_passos,feedback_enviado_em:null,atualizado_em:new Date().toISOString()};
  const op=anterior?c.db.from("locacao_anuncios_semanas").update(dados).eq("tenant_id",c.tenant).eq("id",anterior.id).select("id").single():c.db.from("locacao_anuncios_semanas").insert({...dados,tenant_id:c.tenant,anuncio_id,semana_inicio,criado_por:c.usuario}).select("id").single();
  if(!(await checar(op,"salvar acompanhamento semanal")))return;
  await avisar("sucesso","Acompanhamento salvo. O feedback está pronto para revisar."); revalidatePath("/locacao/anuncios");
}
export async function marcarFeedback(form:FormData) {
  const c=await contexto(); if(!c)return;
  const id=texto(form,"id"), enviado=texto(form,"enviado");
  if(!uuid(id)||!["sim","nao"].includes(enviado)){await avisar("erro","Registro inválido.");return;}
  const op=c.db.from("locacao_anuncios_semanas").update({feedback_enviado_em:enviado==="sim"?new Date().toISOString():null}).eq("tenant_id",c.tenant).eq("id",id).select("id").single();
  if(!(await checar(op,"atualizar situação do feedback")))return;
  await avisar("sucesso",enviado==="sim"?"Envio manual registrado.":"Feedback reaberto para revisão."); revalidatePath("/locacao/anuncios");
}
