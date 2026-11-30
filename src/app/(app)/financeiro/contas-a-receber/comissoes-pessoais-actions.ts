"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function numero(valor: FormDataEntryValue | null): number {
  const raw=String(valor??"").trim().replace(/\s/g,"");
  return Number(raw.includes(",")?raw.replace(/\./g,"").replace(",","."):raw);
}
async function usuario() {
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user) throw new Error("É necessário entrar na sua conta.");
  return {db,user};
}
function atualizar() {
  revalidatePath("/financeiro/lancamentos");
  revalidatePath("/financeiro/contas-a-receber");
}
export async function adicionarComissaoPessoal(form:FormData) {
  const {db,user}=await usuario();
  const imovel=String(form.get("imovel")??"").trim().slice(0,200);
  const previsto=numero(form.get("valor_previsto"));
  const num=Number(form.get("parcela_numero")??1), total=Number(form.get("parcelas_total")??1);
  if(imovel.length<2 || !Number.isFinite(previsto) || previsto<0 || num<1 || total<num || total>24) throw new Error("Preencha corretamente o imóvel, o valor e as parcelas.");
  const codigo=String(form.get("codigo_san")??"").trim();
  const {error}=await db.from("financeiro_comissoes_pessoais").insert({
    usuario_id:user.id,imovel,codigo_san:codigo||null,parcela_numero:num,parcelas_total:total,
    valor_previsto:previsto,valor_recebido:0,
    data_prevista:String(form.get("data_prevista")??"")||null,
    observacoes:String(form.get("observacoes")??"").trim()||null
  });
  if(error) throw new Error(error.message);
  atualizar();
}
export async function atualizarRecebimentoPessoal(form:FormData) {
  const {db,user}=await usuario();
  const id=String(form.get("id")??"");
  const recebido=numero(form.get("valor_recebido"));
  const {data:registro,error:erro}=await db.from("financeiro_comissoes_pessoais")
    .select("valor_previsto").eq("id",id).eq("usuario_id",user.id).single();
  if(erro||!registro) throw new Error("Comissão não encontrada.");
  if(!Number.isFinite(recebido)||recebido<0||recebido>Number(registro.valor_previsto)) throw new Error("Valor recebido fora do intervalo permitido.");
  const data=String(form.get("data_recebida")??"");
  const {error}=await db.from("financeiro_comissoes_pessoais").update({
    valor_recebido:recebido,data_recebida:recebido>0 ? data||null : null,
    atualizado_em:new Date().toISOString()
  }).eq("id",id).eq("usuario_id",user.id);
  if(error) throw new Error(error.message);
  atualizar();
}
export async function excluirComissaoPessoal(form:FormData) {
  const {db,user}=await usuario();
  const id=String(form.get("id")??"");
  const {error}=await db.from("financeiro_comissoes_pessoais").delete().eq("id",id).eq("usuario_id",user.id);
  if(error) throw new Error(error.message);
  atualizar();
}
