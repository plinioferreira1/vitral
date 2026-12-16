"use server";
import { aniversario, referenciaValida } from "@/lib/locacao/ciclos";
import { somarDiasISO } from "@/lib/inicio-v08";
import { hojeISO } from "@/lib/data-br";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { GESTORES, exigirUsuario } from "@/lib/usuario-atual";
import { createClient } from "@/lib/supabase/server";
import { avisar, checar } from "@/lib/aviso";
import { dataISOValida, inicioSemana, lerValorCentavos } from "@/lib/locacao-anuncios";
import { CAMPOS, calcularReajuste, etapaValida, tipoValido, uuidValido } from "@/lib/locacao/operacao";
const texto=(f:FormData,chave:string)=>String(f.get(chave)??"").trim();
const BASE="/locacao/operacao";
async function contexto() {
 const sessao=await exigirUsuario(); if(!sessao)return null;
 const db=await createClient();
 const [{data:categoria},{data:editar}]=await Promise.all([db.rpc("usuario_tem_categoria",{p_categoria:"locacao"}),db.rpc("usuario_pode_editar")]);
 if(!categoria||!editar){await avisar("erro","Você não tem permissão para editar a operação de locação.");return null;}
 return {db,tenant:sessao.tenantId,usuario:sessao.userId,gestor:GESTORES.includes(sessao.nivel)};
}
export async function salvarOperacao(f:FormData) {
 const c=await contexto();if(!c)return;
 const tipo=texto(f,"tipo"),id=texto(f,"id"),estado=texto(f,"estado"),titulo=texto(f,"titulo"),descricao=texto(f,"descricao"),responsavel=texto(f,"responsavel"),prioridade=texto(f,"prioridade"),referencia=texto(f,"referencia"),prazo=texto(f,"prazo"),contrato_id=texto(f,"contrato_id"),ficha_proprietario_id=texto(f,"ficha_proprietario_id"),anuncio_id=texto(f,"anuncio_id");
 if(!tipoValido(tipo)||!etapaValida(tipo,estado)||(tipo==="captacao"&&!c.gestor)||[id,contrato_id,ficha_proprietario_id,anuncio_id].some(v=>v&&!uuidValido(v))||!titulo||titulo.length>240||descricao.length>6000||responsavel.length>160||!["normal","alta","urgente"].includes(prioridade)||[referencia,prazo].some(v=>v&&!dataISOValida(v))||(tipo==="seguro"&&referencia&&prazo&&prazo<referencia)){
  await avisar("erro","Confira os campos do registro.");return;
 }
 let vinculo=contrato_id;
 let imovel_ref=texto(f,"imovel_ref");
 if(imovel_ref.length>500){await avisar("erro","Referência do imóvel muito longa.");return;}
 if(id){
  const {data:anterior,error}=await c.db.from("locacao_operacoes").select("id,contrato_id,estado,atualizado_em").eq("tenant_id",c.tenant).eq("tipo",tipo).eq("id",id).maybeSingle();
  if(error||!anterior){await avisar("erro","Registro não encontrado.");return;}
  vinculo=anterior.contrato_id??"";
  if(anterior.atualizado_em!==texto(f,"versao")){await avisar("erro","O registro foi alterado em outra tela. Atualize antes de salvar.");return;}
 } else {
  if(!contrato_id&&!["captacao","nova_locacao","portal"].includes(tipo)){await avisar("erro","Selecione o contrato.");return;}
  if(contrato_id){
   const {data:contrato,error}=await c.db.from("contratos_locacao").select("numero,imoveis(endereco)").eq("id",contrato_id).eq("tenant_id",c.tenant).maybeSingle();
   if(error||!contrato){await avisar("erro","Contrato não encontrado.");return;}
   imovel_ref=contrato.imoveis?.endereco??"Contrato "+contrato.numero;
  }
  if(ficha_proprietario_id){
   if(tipo!=="captacao"||!c.gestor){await avisar("erro","Ficha indisponível.");return;}
   const {data:ficha,error}=await c.db.from("fichas_cadastrais_proprietarios").select("id,imovel_referencia").eq("tenant_id",c.tenant).eq("id",ficha_proprietario_id).eq("status","recebida").maybeSingle();
   if(error||!ficha){await avisar("erro","Ficha não encontrada.");return;} imovel_ref=ficha.imovel_referencia??imovel_ref;
  }
 }
 if(anuncio_id){
  if(!["captacao","portal","nova_locacao"].includes(tipo)){await avisar("erro","Vínculo inválido.");return;}
  const {data:anuncio,error}=await c.db.from("locacao_anuncios").select("imovel").eq("tenant_id",c.tenant).eq("id",anuncio_id).maybeSingle();
  if(error||!anuncio){await avisar("erro","Anúncio não encontrado.");return;} if(!imovel_ref)imovel_ref=anuncio.imovel;
 }
 if(tipo==="portal"&&(!anuncio_id||!referencia||inicioSemana(referencia)!==referencia||!texto(f,"portal"))){await avisar("erro","Informe o anúncio, portal e a segunda-feira da semana.");return;}
 if(["reajuste","renovacao"].includes(tipo)&&!referencia){await avisar("erro","Informe a data contratual de referência.");return;}
 if(tipo==="seguro"&&estado==="vigente"&&(!referencia||!prazo||!texto(f,"apolice")||!texto(f,"seguradora"))){await avisar("erro","Para registrar vigência, informe seguradora, apólice e datas comprovadas.");return;}
 const dados:Record<string,string|number>={};
 for(const campo of CAMPOS[tipo]){
  const v=texto(f,campo.chave);if(v.length>1000||(campo.tipo==="date"&&v&&!dataISOValida(v))||(campo.tipo==="number"&&v&&(!/^\d{1,9}$/.test(v)))){await avisar("erro","Confira "+campo.label+".");return;}
  if(campo.tipo==="url"&&v){try{if(new URL(v).protocol!=="https:")throw new Error();}catch{await avisar("erro","Informe uma URL https válida.");return;}}
  if(v)dados[campo.chave]=campo.tipo==="number"?Number(v):v;
 }
 if(tipo==="reajuste"){
  const base=lerValorCentavos(texto(f,"base")),taxa=texto(f,"percentual");
  if(texto(f,"base")||taxa){const novo=base!=null?calcularReajuste(base,taxa):null;if(base==null||novo===null){await avisar("erro","Informe o aluguel base e o percentual válido.");return;}dados.base_centavos=base;dados.novo_centavos=novo;}
 }
 if(tipo==="manutencao"&&estado==="execucao"&&!dados.autorizacao){await avisar("erro","Informe quem autorizou a execução antes de avançar.");return;}
 if(tipo==="manutencao"&&estado==="concluida"&&!dados.conclusao){await avisar("erro","Informe a data de conclusão.");return;}
 if(["reajuste","renovacao"].includes(tipo)&&["comunicado","concluido"].includes(estado)&&!descricao){await avisar("erro","Registre a conferência e o que foi efetivamente comunicado ou concluído.");return;}
 if((tipo==="reajuste"||tipo==="renovacao")&&estado==="concluido"){
  const {data:contrato}=await c.db.from("contratos_locacao").select("vigencia_inicio,vigencia_fim,aluguel_valor")
    .eq("tenant_id",c.tenant).eq("id",vinculo).eq("ativo",true).maybeSingle();
  if(!contrato||!referenciaValida(tipo,referencia,contrato.vigencia_inicio,contrato.vigencia_fim,String(dados.novo_fim??""))){
    await avisar("erro",tipo==="renovacao"?"Confira o vencimento atual e informe uma nova data posterior.":"Use a data de aniversário do contrato ativo.");return;
  }
  if(tipo==="renovacao")dados.renovado="sim";
  else {
    if(!valoresConferem(contrato.aluguel_valor,Number(dados.base_centavos),Number(dados.novo_centavos))){
      await avisar("erro","Confira o aluguel base do cadastro e o percentual do reajuste.");return;
    }
    dados.aplicado="sim";
  }
 }
 const atual={estado,titulo,descricao,responsavel,prioridade,referencia:referencia||null,prazo:prazo||null,dados,anuncio_id:anuncio_id||null};
 const op=id?c.db.from("locacao_operacoes").update(atual).eq("id",id).eq("tenant_id",c.tenant).eq("tipo",tipo).eq("atualizado_em",texto(f,"versao")).select("id").single():c.db.from("locacao_operacoes").insert({...atual,tenant_id:c.tenant,tipo,contrato_id:contrato_id||null,ficha_proprietario_id:ficha_proprietario_id||null,imovel_ref,criado_por:c.usuario}).select("id").single();
 const resultado=await op;
 if(!await checar(Promise.resolve(resultado),"salvar registro")||!resultado.data)return;
 await avisar("sucesso","Registro salvo.");atualizarAgenda();redirect(BASE+"?aba="+tipo+"&id="+resultado.data.id);
}
export async function moverOperacao(id:string,tipo:string,origem:string,destino:string) {
 const c=await contexto();if(!c||!uuidValido(id)||!tipoValido(tipo)||!etapaValida(tipo,origem)||!etapaValida(tipo,destino)||origem===destino||(tipo==="captacao"&&!c.gestor))return {ok:false,erro:"Movimentação inválida ou sem permissão."};
 if((tipo==="renovacao"||tipo==="reajuste")&&origem==="concluido")return {ok:false,erro:"Ciclo já registrado no contrato."};
 // Estados que exigem comprovação são registrados no formulário de detalhe.
 if((tipo==="manutencao"&&["execucao","concluida"].includes(destino))||(tipo==="seguro"&&destino==="vigente")||(["reajuste","renovacao"].includes(tipo)&&["comunicado","concluido"].includes(destino)))return {ok:false,erro:"Abra o registro e preencha as informações de comprovação para avançar."};
 const r=await c.db.from("locacao_operacoes").update({estado:destino}).eq("tenant_id",c.tenant).eq("id",id).eq("tipo",tipo).eq("estado",origem).select("id").maybeSingle();
 if(r.error||!r.data)return {ok:false,erro:"Não foi possível movimentar. Atualize a página e tente novamente."};
 atualizarAgenda(); return {ok:true,erro:""};
}
export async function incluirOrcamento(f:FormData){
 const c=await contexto();if(!c)return;
 const id=texto(f,"operacao_id"),prestador=texto(f,"prestador"),valor=lerValorCentavos(f.get("valor")),observacoes=texto(f,"observacoes");
 if(!uuidValido(id)||!prestador||prestador.length>240||valor==null||valor>100000000000||observacoes.length>4000){await avisar("erro","Confira os dados do orçamento.");return;}
 const r=await c.db.from("locacao_manutencao_orcamentos").insert({operacao_id:id,prestador,valor_centavos:valor,observacoes,criado_por:c.usuario}).select("id").single();
 if(await checar(Promise.resolve(r),"incluir orçamento")){await avisar("sucesso","Orçamento registrado.");revalidatePath(BASE);}
}
export async function situacaoOrcamento(f:FormData){
 const c=await contexto();if(!c)return;
 const id=texto(f,"id"),status=texto(f,"status");
 if(!uuidValido(id)||!["recebido","aprovado","recusado"].includes(status))return;
 const r=await c.db.from("locacao_manutencao_orcamentos").update({status}).eq("id",id).select("id").single();
 if(await checar(Promise.resolve(r),"atualizar orçamento")){await avisar("sucesso","Situação registrada. Nenhum pagamento foi realizado.");revalidatePath(BASE);}
}

function valoresConferem(atual:number|null, base:number, novo:number) {
  return Number.isSafeInteger(base) && base>0 && Number.isSafeInteger(novo) && novo>0 &&
    (atual===null || Math.round(atual*100)===base);
}

function atualizarAgenda() {
  revalidatePath("/");
  revalidatePath("/locacao");
  revalidatePath(BASE);
  revalidatePath("/locacao/[id]", "page");
}

export async function concluirCiclo(f: FormData) {
  const c = await contexto();
  if (!c) return;
  const tipo = texto(f, "tipo"), id = texto(f, "contrato_id");
  const referencia = texto(f, "referencia"), novoFim = texto(f, "novo_fim");
  const hoje = hojeISO();
  if (!uuidValido(id) || (tipo !== "reajuste" && tipo !== "renovacao") ||
      !dataISOValida(referencia) || referencia > somarDiasISO(hoje, 60) ||
      (tipo === "reajuste" && referencia < hoje.slice(0, 7) + "-01") ||
      (tipo === "renovacao" && !dataISOValida(novoFim))) {
    await avisar("erro", "Confira a referência e a nova data do contrato.");
    return;
  }
  const [contrato, anterior] = await Promise.all([
    c.db.from("contratos_locacao").select("numero,vigencia_inicio,vigencia_fim,aluguel_valor,imoveis(endereco)")
      .eq("tenant_id", c.tenant).eq("id", id).eq("ativo", true).maybeSingle(),
    c.db.from("locacao_operacoes").select("id,estado,dados,atualizado_em")
      .eq("tenant_id", c.tenant).eq("contrato_id", id).eq("tipo", tipo).eq("referencia", referencia).maybeSingle(),
  ]);
  const dadosContrato = contrato.data, registro = anterior.data;
  if (contrato.error || anterior.error || !dadosContrato || registro?.estado === "concluido" ||
      !referenciaValida(tipo, referencia, dadosContrato.vigencia_inicio, dadosContrato.vigencia_fim, novoFim)) {
    await avisar("erro", "Confira a vigência. A data mudou ou este ciclo já foi registrado.");
    atualizarAgenda();
    return;
  }
  const renovacao = tipo === "renovacao";
  const dados = registro?.dados;
  const base=lerValorCentavos(f.get("anterior")), novo=lerValorCentavos(f.get("novo"));
  const somenteRegistro = texto(f,"somente_registro")==="sim";
  if(!renovacao && !somenteRegistro && (!base || !novo || !valoresConferem(dadosContrato.aluguel_valor,base,novo))){
    await avisar("erro","Confira o aluguel anterior no cadastro e informe o novo valor.");return;
  }
  const campos = {
    estado: "concluido",
    ...(renovacao ? { dados: { ...(dados && typeof dados === "object" && !Array.isArray(dados) ? dados : {}),
      novo_fim: novoFim, renovado: "sim" } } : somenteRegistro ? {} : {dados:{
        ...(dados && typeof dados === "object" && !Array.isArray(dados) ? dados : {}),
        base_centavos:base!, novo_centavos:novo!, aplicado:"sim",
      }}),
  };
  const op = registro
    ? c.db.from("locacao_operacoes").update(campos).eq("id", registro.id).eq("tenant_id", c.tenant)
        .eq("atualizado_em", registro.atualizado_em).select("id").single()
    : c.db.from("locacao_operacoes").insert({
        ...campos, tenant_id: c.tenant, criado_por: c.usuario, contrato_id: id, tipo, referencia,
        imovel_ref: dadosContrato.imoveis?.endereco ?? dadosContrato.numero,
        titulo: ((renovacao ? "Renovação" : "Reajuste") + " — " + dadosContrato.numero).slice(0, 240),
        descricao: renovacao ? "Renovação confirmada na agenda." : "Reajuste confirmado na agenda.",
      }).select("id").single();
  if (!await checar(op, "confirmar o ciclo")) return;
  atualizarAgenda();
  const proxima = renovacao ? novoFim : aniversario(dadosContrato.vigencia_inicio!, Number(referencia.slice(0, 4)) + 1);
  await avisar("sucesso", (renovacao ? "Contrato renovado até " : "Próximo reajuste em ") + proxima.split("-").reverse().join("/") + ".");
}
