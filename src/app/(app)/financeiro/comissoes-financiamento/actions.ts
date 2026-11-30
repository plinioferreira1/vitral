"use server";

import { revalidatePath } from "next/cache";
import { avisar } from "@/lib/aviso";
import { createClient } from "@/lib/supabase/server";
import { exigirUsuario, GESTORES } from "@/lib/usuario-atual";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function data(v:FormDataEntryValue|null):string|null {
  const s=String(v??"").trim();
  if(!s)return null;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(new Date(s+"T12:00:00Z").getTime())||new Date(s+"T12:00:00Z").toISOString().slice(0,10)!==s) throw Error("Data inválida.");
  return s;
}
function dinheiro(v:FormDataEntryValue|null):number|null {
  const s=String(v??"").trim();
  if(!s)return null;
  const n=Number(s.replace(",","."));
  if(!Number.isFinite(n)||n<0||Math.round(n*100)!==n*100 && Math.abs(Math.round(n*100)-n*100)>1e-7) throw Error("Informe valores monetários com até duas casas decimais.");
  return n;
}
function obrigatorioValor(v:FormDataEntryValue|null) {
  const n=dinheiro(v);
  if(n===null)throw Error("Informe o valor.");
  return n;
}
function pct(v:FormDataEntryValue|null, padrao:number):number {
  const n=v===null?padrao:Number(String(v).replace(",","."));
  if(!Number.isFinite(n)||n<0||n>100)throw Error("Percentual inválido.");
  return n;
}
async function contexto(processoId:string) {
  const usuario=await exigirUsuario(GESTORES);
  if(!usuario) return null;
  if(!UUID.test(processoId)) throw Error("Processo inválido.");
  const db=await createClient();
  const {data:processo,error}=await db.from("processos").select("id,categoria,tenant_id,status").eq("id",processoId).eq("tenant_id",usuario.tenantId).maybeSingle();
  if(error||!processo||processo.categoria!=="financiamento")throw Error("Processo de financiamento não encontrado.");
  return {db,usuario,processo};
}
function atualizar(){
  revalidatePath("/financeiro/comissoes-financiamento");
  revalidatePath("/financeiro");
}
export async function salvarComissaoFinanciamento(form:FormData) {
  try {
    const processoId=String(form.get("processo_id")??"");
    const ctx=await contexto(processoId);
    if(!ctx)return;
    const valor=dinheiro(form.get("comissao_banco"));
    const contrato=data(form.get("contrato_gerado_em"));
    const conduziu=form.get("jefte_conduziu")==="on";
    const captou=conduziu&&form.get("jefte_captou")==="on";
    const indicadorRaw=String(form.get("indicador_id")??"").trim();
    const indicador=indicadorRaw&&UUID.test(indicadorRaw)?indicadorRaw:null;
    if(indicadorRaw&&!indicador)throw Error("Corretor indicador inválido.");
    if(indicador&&!conduziu)throw Error("A indicação exige que Jefté conduza a operação.");
    if(indicador) {
      const {data:corretor}=await ctx.db.from("corretores").select("id").eq("id",indicador).eq("tenant_id",ctx.usuario.tenantId).maybeSingle();
      if(!corretor)throw Error("Indicador não pertence à imobiliária.");
    }
    const plinio=pct(form.get("plinio_percentual"),10);
    const indicacao=pct(form.get("indicacao_percentual"),20);
    const total=(conduziu?20:0)+(captou?25:0)+(conduziu?plinio:0)+(indicador?indicacao:0);
    if(total>100)throw Error("Rateio supera 100% da comissão.");
    const {data:anterior}=await ctx.db.from("financeiro_comissoes_financiamento")
      .select("id,banco_recebido,jefte_pago,plinio_pago,indicador_pago").eq("processo_id",processoId).eq("tenant_id",ctx.usuario.tenantId).maybeSingle();
    if(anterior) {
      if(valor===null && (Number(anterior.banco_recebido)>0||Number(anterior.jefte_pago)>0||
       Number(anterior.plinio_pago)>0||Number(anterior.indicador_pago)>0))
         throw Error("Não é possível apagar a comissão bancária enquanto houver recebimentos registrados.");
      if(valor!==null) {
        const limite=(p:number)=>Math.round(valor*p)/100;
        if(Number(anterior.banco_recebido)>valor+0.005
         ||Number(anterior.jefte_pago)>limite((conduziu?20:0)+(captou?25:0))+0.005
         ||Number(anterior.plinio_pago)>limite(conduziu?plinio:0)+0.005
         ||Number(anterior.indicador_pago)>limite(indicador?indicacao:0)+0.005)
          throw Error("O novo rateio é menor que valores já registrados como recebidos ou repassados.");
      }
    }
    const campos={
      contrato_gerado_em:contrato,comissao_banco:valor,
      jefte_conduziu:conduziu,jefte_captou:captou,indicador_id:indicador,
      plinio_percentual:plinio,indicacao_percentual:indicacao,
      observacoes:String(form.get("observacoes")??"").trim().slice(0,3000)||null,
      atualizado_em:new Date().toISOString()
    };
    const {error}=anterior
      ?await ctx.db.from("financeiro_comissoes_financiamento").update(campos)
        .eq("id",anterior.id).eq("tenant_id",ctx.usuario.tenantId)
      :await ctx.db.from("financeiro_comissoes_financiamento").insert({
        ...campos, tenant_id:ctx.usuario.tenantId,processo_id:processoId
      });
    if(error)throw Error(error.message);
    atualizar();
    await avisar("sucesso","Rateio salvo. Nenhum recebimento ou repasse foi realizado automaticamente.");
  } catch(e) {
    await avisar("erro",e instanceof Error?e.message:"Não foi possível salvar a comissão.");
  }
}
export async function salvarPagamentosFinanciamento(form:FormData) {
  try {
    const processoId=String(form.get("processo_id")??"");
    const ctx=await contexto(processoId);
    if(!ctx)return;
    const {data:p,error:erro}=await ctx.db.from("financeiro_comissoes_financiamento")
      .select("*").eq("tenant_id",ctx.usuario.tenantId).eq("processo_id",processoId).maybeSingle();
    if(erro||!p)throw Error("Cadastre o rateio antes de registrar os pagamentos.");
    if(p.comissao_banco===null)throw Error("Confirme o valor da comissão do banco antes de registrar pagamentos.");
    const bruto=Number(p.comissao_banco);
    const limite=(taxa:number)=>Math.round(bruto*taxa)/100;
    const valores={
      banco_recebido:obrigatorioValor(form.get("banco_recebido")),
      jefte_pago:obrigatorioValor(form.get("jefte_pago")),
      plinio_pago:obrigatorioValor(form.get("plinio_pago")),
      indicador_pago:obrigatorioValor(form.get("indicador_pago"))
    };
    const teto={
      banco_recebido:bruto,
      jefte_pago:limite((p.jefte_conduziu?20:0)+(p.jefte_captou?25:0)),
      plinio_pago:limite(p.jefte_conduziu?Number(p.plinio_percentual):0),
      indicador_pago:limite(p.indicador_id?Number(p.indicacao_percentual):0)
    };
    for(const key of Object.keys(valores) as (keyof typeof valores)[]) {
      if(valores[key]>teto[key]+0.005)throw Error("Valor de "+key+" supera o previsto.");
    }
    const datas={
      banco_recebido_em:data(form.get("banco_recebido_em")),
      jefte_pago_em:data(form.get("jefte_pago_em")),
      plinio_pago_em:data(form.get("plinio_pago_em")),
      indicador_pago_em:data(form.get("indicador_pago_em"))
    };
    for(const [chave,v] of Object.entries(valores)){
      const k=(chave+"_em") as keyof typeof datas;
      if(v>0&&!datas[k])throw Error("Informe a data de cada valor recebido ou repassado.");
      if(v===0)datas[k]=null;
    }
    const {error}=await ctx.db.from("financeiro_comissoes_financiamento").update({
      ...valores,...datas,atualizado_em:new Date().toISOString()
    }).eq("id",p.id).eq("tenant_id",ctx.usuario.tenantId);
    if(error)throw Error(error.message);
    atualizar();
    await avisar("sucesso","Conciliação e repasses atualizados. Os valores são acumulados por participante.");
  }catch(e){
    await avisar("erro",e instanceof Error?e.message:"Não foi possível atualizar os recebimentos.");
  }
}
