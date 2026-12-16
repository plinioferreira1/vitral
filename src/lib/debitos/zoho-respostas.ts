import { codigoDoAssunto, idInternet } from "./retornos";
/**
 * Consulta read-only ao Zoho Mail da locação.
 * Requer OAuth explícito da conta locacao@sacraimoveis.com.br.
 * Nenhuma credencial SMTP/Zoho de envio é reutilizada para leitura.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { confirmaUnidade, codigoUnidadeResposta, lerConfirmacaoCondominio } from "./resposta-automatica";

type EmailZoho = {
  messageId: string; folderId: string; fromAddress: string;
  subject: string; summary: string; receivedTime: string;
  hasAttachment?: string | number | boolean;
};
type Solicitacao = {
  id:string; tenant_id:string; administradora_id:string|null;
  destinatario:string; codigo_resposta:string|null; enviado_em:string; competencia:string;
};
const EMAIL_LOCACAO = "locacao@sacraimoveis.com.br";
const DATACENTERS: Record<string,{accounts:string;mail:string}> = {
  com:{accounts:"https://accounts.zoho.com",mail:"https://mail.zoho.com"},
  eu:{accounts:"https://accounts.zoho.eu",mail:"https://mail.zoho.eu"},
  in:{accounts:"https://accounts.zoho.in",mail:"https://mail.zoho.in"},
  com_au:{accounts:"https://accounts.zoho.com.au",mail:"https://mail.zoho.com.au"},
};
export function zohoLocacaoConfigurado():boolean {
  return Boolean(process.env.ZOHO_LOCACAO_CLIENT_ID &&
    process.env.ZOHO_LOCACAO_CLIENT_SECRET && process.env.ZOHO_LOCACAO_REFRESH_TOKEN &&
    process.env.ZOHO_LOCACAO_ACCOUNT_ID);
}
function enderecoEmail(v:string):string {
  const partes=v.toLowerCase().match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/);
  return partes?.[0]||"";
}
function textoLimpo(v:unknown,max=500):string {
  return String(v??"").replace(/<[^>]*>/g," ").replace(/&(?:nbsp|amp|quot|lt|gt);/gi," ")
    .replace(/[\x00-\x1F\x7F]/g," ").replace(/\s+/g," ").trim().slice(0,max);
}
async function jsonZoho<T>(url:string,token:string):Promise<T> {
  const res=await fetch(url,{
    headers:{Authorization:"Zoho-oauthtoken "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(12000),
  });
  if(!res.ok)throw new Error("Zoho Mail retornou erro HTTP "+res.status);
  const obj=await res.json() as {status?:{code?:number};data?:T};
  if(obj.status?.code && obj.status.code!==200)throw new Error("Zoho Mail: retorno "+obj.status.code);
  if(!obj.data)throw new Error("Zoho Mail não retornou dados válidos.");
  return obj.data;
}
async function acessoZoho() {
  const dc=DATACENTERS[process.env.ZOHO_LOCACAO_DC||"com"]??DATACENTERS.com;
  const cred=new URLSearchParams({
    refresh_token:process.env.ZOHO_LOCACAO_REFRESH_TOKEN!,
    client_id:process.env.ZOHO_LOCACAO_CLIENT_ID!,
    client_secret:process.env.ZOHO_LOCACAO_CLIENT_SECRET!,
    grant_type:"refresh_token",
  });
  const tokenRes=await fetch(dc.accounts+"/oauth/v2/token",{
    method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:cred,cache:"no-store",signal:AbortSignal.timeout(12000)
  });
  // O endpoint OAuth pode responder HTTP 200 mesmo quando o refresh token foi revogado.
  // Nunca registrar tokens, segredos ou corpo bruto da resposta em logs.
  const tokenObj=await tokenRes.json().catch(()=>null) as {access_token?:string;error?:string} | null;
  if(!tokenRes.ok || !tokenObj?.access_token) {
    switch (tokenObj?.error) {
      case "invalid_client":
      case "invalid_client_secret":
        throw new Error("Zoho OAuth: identificador/segredo do aplicativo inválidos ou datacenter incorreto. Revise as credenciais.");
      case "invalid_code":
        throw new Error("Zoho OAuth: autorização de leitura expirada, inválida ou revogada. Reautorize locacao@sacraimoveis.com.br e atualize o refresh token.");
      case "access_denied":
        throw new Error("Zoho OAuth: acesso à leitura de e-mails não autorizado para a conta de locação.");
      default:
        throw new Error("Zoho OAuth: falha ao renovar o acesso (HTTP "+tokenRes.status+"). Verifique a autorização da conta.");
    }
  }
  const base=dc.mail+"/api/accounts/"+encodeURIComponent(process.env.ZOHO_LOCACAO_ACCOUNT_ID!);
  let pastaId=process.env.ZOHO_LOCACAO_FOLDER_ID;
  if(!pastaId){
    const pastas=await jsonZoho<{folderId:string;folderType:string;folderName:string}[]>(base+"/folders",tokenObj.access_token);
    pastaId=pastas.find(p=>p.folderType?.toLowerCase()==="inbox"||p.folderName?.toLowerCase()==="inbox")?.folderId;
  }
  if(!pastaId)throw new Error("A caixa de entrada do Zoho Mail não foi encontrada.");
  return {base,token:tokenObj.access_token,pastaId};
}

export async function cabecalhoParaResposta(id:string) {
  if(!/^\d{1,30}$/.test(id)) return null;
  const {base,token,pastaId}=await acessoZoho();
  const url=base+"/folders/"+encodeURIComponent(pastaId)+"/messages/"+id+"/header?raw=true";
  const dados=await jsonZoho<{headerContent:string}>(url,token);
  return idInternet(dados.headerContent);
}

async function buscarMensagens() {
  const {base,token,pastaId}=await acessoZoho();
  const url=base+"/messages/view?folderId="+encodeURIComponent(pastaId)+"&limit=100&start=1&status=all";

  return { mensagens: await jsonZoho<EmailZoho[]>(url, token), base, token, pastaId };
}
export async function sincronizarRespostasZoho(db:SupabaseClient):Promise<{status:string;novas:number;analisadas:number;conferidas:number}> {
  if(!zohoLocacaoConfigurado())return {status:"aguardando_autorizacao",novas:0,analisadas:0,conferidas:0};
  const { mensagens, base, token: acesso, pastaId } = await buscarMensagens();
  const corte=Date.now()-60*24*3600000;
  const {data,error}=await db.from("debitos_solicitacoes")
    .select("id,tenant_id,administradora_id,destinatario,codigo_resposta,enviado_em,competencia")
    .gte("enviado_em",new Date(corte).toISOString()).neq("status","falha").limit(1000);
  if(error)throw new Error("Não foi possível consultar as solicitações da locação.");
  const solicitacoes=(data??[]) as Solicitacao[];
  const codigos=new Map(solicitacoes.filter(s=>s.codigo_resposta).map(s=>[s.codigo_resposta!.toLowerCase(),s]));
  const {data:adms,error:erroAdms}=await db.from("condominio_administradoras")
    .select("id,tenant_id,email_solicitacao").limit(1000);
  if(erroAdms)throw new Error("Não foi possível carregar os contatos das administradoras.");
  const contatos=new Map<string,{tenant_id:string;id:string}[]>();
  for(const a of adms??[]){
    const email=enderecoEmail(a.email_solicitacao||"");
    if(!email)continue;
    contatos.set(email,[...(contatos.get(email)||[]),{tenant_id:a.tenant_id,id:a.id}]);
  }
  let novas=0,analisadas=0;
  // Coleta primeiro, grava em poucos lotes. Antes, um request ao banco para
  // cada e-mail fazia o botão aguardar por dezenas de chamadas sequenciais.
  const registros=new Map<string,{
    tenant_id:string;mensagem_id:string;solicitacao_id:string|null;
    administradora_id:string|null;remetente:string;assunto:string;
    resumo:string;recebido_em:string;tem_anexo:boolean;
  }>();
  const candidatosAutomaticos = new Map<string, { mensagem: EmailZoho; pedido: Solicitacao }>();
  for(const m of mensagens){
    const ts=Number(m.receivedTime);
    if(!Number.isFinite(ts)||ts<corte||ts>Date.now()+3600000)continue;
    const remetente=enderecoEmail(m.fromAddress);
    if(!remetente||remetente===EMAIL_LOCACAO)continue;
    const assunto=textoLimpo(m.subject,400);
    const token=codigoDoAssunto(assunto);
    const porCodigo=token?codigos.get(token):undefined;
    // Um remetente pode representar vários imóveis e também enviar boletos.
    const candidatos=solicitacoes.filter(s=>enderecoEmail(s.destinatario)===remetente &&
      ts>=new Date(s.enviado_em).getTime()-3600000);
    const solicitacao=porCodigo&&candidatos.some(c=>c.id===porCodigo.id)?porCodigo:undefined;
    if(!solicitacao && !/^(re|res|fw|enc):.*(d[eé]bitos|inadimpl[eê]ncia|posi[cç][aã]o condominial)/i.test(assunto))continue;
    const administradoras=contatos.get(remetente)||[];
    const porAdm=solicitacao?.administradora_id?administradoras.find(a=>a.id===solicitacao!.administradora_id):undefined;
    const adm=porAdm||(administradoras.length===1?administradoras[0]:undefined);
    const tenantId=solicitacao?.tenant_id||adm?.tenant_id;
    if(!tenantId)continue; // Não copiar mensagens pessoais ou não relacionadas à locação.
    analisadas++;
    const registro={
      tenant_id:tenantId,mensagem_id:String(m.messageId),
      solicitacao_id:solicitacao?.id??null,
      administradora_id:solicitacao?.administradora_id??adm?.id??null,
      remetente,assunto,resumo:textoLimpo(m.summary),
      recebido_em:new Date(ts).toISOString(),
      tem_anexo:["1","true","yes"].includes(String(m.hasAttachment).toLowerCase()),
    };
    // A mesma mensagem pode aparecer mais de uma vez no retorno do provedor.
    // A chave preserva a separação entre empresas.
    const chave = tenantId + ":" + registro.mensagem_id;
    registros.set(chave,registro);
    if (porCodigo && solicitacao?.id === porCodigo.id && !registro.tem_anexo && (/^[a-f0-9]{12}\s*\|/i.test(registro.resumo) || /unidade\s+[a-z]+-\d+/i.test(registro.resumo))) {
      candidatosAutomaticos.set(chave, { mensagem: m, pedido: porCodigo });
    }
  }
  const lista=[...registros.values()];
  for(let inicio=0;inicio<lista.length;inicio+=50){
    const lote=lista.slice(inicio,inicio+50);
    const {data:gravados,error:erro}=await db.from("debitos_respostas_email")
      .upsert(lote,{onConflict:"tenant_id,mensagem_id",ignoreDuplicates:true})
      .select("id");
    if(erro)throw new Error("Falha ao registrar as respostas das administradoras.");
    novas+=gravados?.length??0;
  }
  const resultados = await Promise.allSettled([...candidatosAutomaticos.values()].slice(0, 12).map(async ({ mensagem, pedido }) => {
    const { data: resposta } = await db.from("debitos_respostas_email").select("id")
      .eq("tenant_id", pedido.tenant_id).eq("mensagem_id", String(mensagem.messageId)).maybeSingle();
    if (!resposta) return 0;
    const { data: itens, error: erro } = await db.from("debitos_solicitacao_itens").select("id,verificacao_id,resultado,descricao_unidade")
      .eq("solicitacao_id", pedido.id);
    if (erro || !itens?.some(i => !i.resultado)) return 0;
    const caminho = base + "/folders/" + encodeURIComponent(mensagem.folderId || pastaId)
      + "/messages/" + encodeURIComponent(mensagem.messageId) + "/content?includeBlockContent=true";
    const corpo = await jsonZoho<{ content: string }>(caminho, acesso);
    const codigos = lerConfirmacaoCondominio(corpo.content ?? "", pedido.competencia);
    if (!codigos.length) {
      const item = itens[0];
      const mes = new Date(Number(mensagem.receivedTime) - 3*3600000).toISOString().slice(0,7);
      if (itens.length !== 1 || !item.verificacao_id || mes !== pedido.competencia.slice(0,7)
        || !confirmaUnidade(corpo.content ?? "", item.descricao_unidade ?? "")) return 0;
      const {data: retornos} = await db.from("debitos_respostas_email").select("id")
        .eq("tenant_id",pedido.tenant_id).eq("solicitacao_id",pedido.id).limit(2);
      if (retornos?.length !== 1 || retornos[0].id !== resposta.id) return 0;
      codigos.push(codigoUnidadeResposta(pedido.codigo_resposta!, item.verificacao_id));
    }
    const mapeados = codigos.map(codigo => itens.filter(i => i.verificacao_id && codigoUnidadeResposta(pedido.codigo_resposta!, i.verificacao_id) === codigo));
    if (mapeados.some(iguais => iguais.length !== 1)) return 0;
    const { data: qtd, error } = await db.rpc("debitos_confirmar_resposta_zoho", { p_resposta: resposta.id, p_itens: mapeados.map(iguais => iguais[0].id) });
    if (error && error.code !== "PGRST202") throw new Error("Falha ao confirmar resposta estruturada");
    return Number(qtd) || 0;
  }));
  const conferidas = resultados.reduce((total, resultado) => total + (resultado.status === "fulfilled" ? resultado.value : 0), 0);
  return {status:"sincronizado",novas,analisadas,conferidas};
}
