import { addDays, format, parseISO } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";
import { proximaOcorrenciaLocacao, type RegraTarefa } from "@/lib/tarefas-recorrentes";
import { createAdminClient } from "@/lib/supabase/admin";
import { proximoDiaUtilFinanceiro } from "@/lib/calendario-financeiro";

const hojeBrasilia=()=>{
 const partes=new Intl.DateTimeFormat("en-US",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const n=(t:string)=>Number(partes.find(p=>p.type===t)?.value??0);
 return new Date(Date.UTC(n("year"),n("month")-1,n("day"))).toISOString().slice(0,10);
};
/** Primeiro dia útil do mês, seguindo o calendário financeiro do DF. */
export function primeiroDiaUtilDoMes(mes:string):string{
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error("Mês inválido");
 return proximoDiaUtilFinanceiro(mes+"-01");
}

/** Personaliza a competência a conciliar sem alterar o modelo da recorrência. */
export function tituloDaRecorrencia(titulo:string,data:string):string{
 if(!titulo.includes("{{mes_anterior}}")) return titulo;
 const [ano,mes]=data.split("-").map(Number);
 if(!ano||!mes)throw new Error("Data inválida");
 const anterior=new Date(Date.UTC(ano,mes-2,1));
 const rotulo=new Intl.DateTimeFormat("pt-BR",{timeZone:"UTC",month:"long",year:"numeric"}).format(anterior);
 return titulo.replace(/{{mes_anterior}}/g,rotulo);
}
export function proximoVencimento(data:string,periodicidade:string,diaBase?:number):string{
 const [ano,mes,dia]=data.split("-").map(Number);
 if(!ano||!mes||!dia)throw new Error("Data inválida");
 if(periodicidade==="mensal_primeiro_dia_util"){
   const proximo=new Date(Date.UTC(ano,mes,1)).toISOString().slice(0,7);
   return primeiroDiaUtilDoMes(proximo);
 }
 const p=periodicidade==="diaria"?1:periodicidade==="semanal"?7:0;
 if(p)return new Date(Date.UTC(ano,mes-1,dia+p)).toISOString().slice(0,10);
 if(periodicidade!=="mensal")throw new Error("Periodicidade inválida");
 const ultimoDia=new Date(Date.UTC(ano,mes+1,0)).getUTCDate();
 return new Date(Date.UTC(ano,mes,Math.min(diaBase??dia,ultimoDia))).toISOString().slice(0,10);
}
/** Rodar por agendamento. Repetições sobrevivem a retries sem duplicar tarefas. */
export async function gerarDemandasRecorrentes():Promise<{geradas:number;falhas:number}>{
 const db=createAdminClient();
 const hoje=hojeBrasilia();
 const {data:rotinas,error}=await db.from("demandas_recorrencias")
  .select("id,tenant_id,solicitante_id,responsavel_id,titulo,descricao,prioridade,periodicidade,proxima_data,dia_base,categoria_id")
  .eq("ativa",true).lte("proxima_data",hoje).order("proxima_data",{ascending:true}).limit(100);
 if(error)throw new Error("Falha ao consultar demandas recorrentes");
 let geradas=0,falhas=0;
 for(const rotina of rotinas??[]){
  try{
   const origem = rotina.periodicidade === "locacao"
     ? await (db as unknown as SupabaseClient).from("tarefas_mensais").select("id,nome,tipo_regra,dia_fixo,periodicidade")
       .eq("tenant_id", rotina.tenant_id).eq("recorrencia_demanda_id", rotina.id).maybeSingle()
     : null;
   if (origem && (origem.error || !origem.data)) throw new Error("Rotina de Locação sem vínculo");
   const regra = origem?.data as RegraTarefa | undefined;
   let data=rotina.proxima_data;
   // No máximo 14 ocorrências por execução por rotina; não criar backlog ilimitado.
   for(let i=0;i<14&&data<=hoje;i++){
    const ocorrencia = regra ? proximaOcorrenciaLocacao(regra, data) : null;
    if (regra && !ocorrencia) throw new Error("Não foi possível calcular a ocorrência");
    if (ocorrencia) {
      data = format(ocorrencia.data, "yyyy-MM-dd");
      if (data > hoje) break;
      const { data: anterior, error: falha } = await db.from("tarefas_mensais_status").select("concluida")
        .eq("tarefa_id", regra!.id).eq("competencia", ocorrencia.competencia).maybeSingle();
      if (falha) throw falha;
      if (anterior?.concluida) {
        data = format(addDays(parseISO(data), 1), "yyyy-MM-dd");
        continue;
      }
    }
    const {error:insertError}=await db.from("demandas").insert({
      tenant_id:rotina.tenant_id,solicitante_id:rotina.solicitante_id,
      responsavel_id:rotina.responsavel_id,titulo:tituloDaRecorrencia(regra?.nome ?? rotina.titulo,data),descricao:rotina.descricao,
      prioridade:rotina.prioridade,prazo:data,recorrencia_id:rotina.id,recorrencia_data:data,categoria_id:rotina.categoria_id,
    });
    if(insertError&&insertError.code!=="23505")throw new Error("Não foi possível gerar recorrência");
    if(!insertError)geradas++;
    data=regra ? format(addDays(parseISO(data), 1), "yyyy-MM-dd") : proximoVencimento(data,rotina.periodicidade,rotina.dia_base);
   }
   if (regra) {
     const proxima = proximaOcorrenciaLocacao(regra, data);
     if (!proxima) throw new Error("Rotina sem próxima ocorrência");
     data = format(proxima.data, "yyyy-MM-dd");
   }
   const {error:erroUpdate}=await db.from("demandas_recorrencias").update({proxima_data:data,atualizada_em:new Date().toISOString()})
    .eq("id",rotina.id).eq("tenant_id",rotina.tenant_id).eq("proxima_data",rotina.proxima_data);
   if(erroUpdate)throw new Error("Não foi possível avançar a próxima execução");
  }catch(e){falhas++;console.error("Falha de recorrência",rotina.id,e instanceof Error?e.message:"erro");}
 }
 return {geradas,falhas};
}
