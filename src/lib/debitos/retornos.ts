/** Identifica apenas a conversa. O teor da mensagem nunca altera o saldo. */
export function codigoDoAssunto(assunto:string) {
  const codigos = [...assunto.matchAll(/\[VITRAL:([a-f0-9]{16})\]/gi)];
  return codigos.length === 1 ? codigos[0][1].toLowerCase() : null;
}

type Pedido = {id:string; codigo_resposta:string|null; enviado_em:string; status:string};
type Mensagem = {solicitacao_id:string|null; assunto:string; recebido_em:string};
export function doPedido(p:Pedido,r:Mensagem) {
  return p.status !== "falha" && r.solicitacao_id===p.id && !!p.codigo_resposta &&
    codigoDoAssunto(r.assunto)===p.codigo_resposta.toLowerCase() &&
    Date.parse(r.recebido_em)>=Date.parse(p.enviado_em)-3600000;
}

export function assuntoDaResposta(resumo:string|null,anexo:boolean) {
  const s=(resumo??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  if (/\b(bloco|torre|unidade|condominio|endereco|nome completo|nome total)\b/.test(s) &&
      /\?|\b(informar|informe|confirmar|confirme|qual|precisamos|esclarecer)\b/.test(s)) return "Completar identificação";
  if(anexo)return "Conferir anexo";
  return "Resposta recebida · conferir";
}

export function idInternet(cabecalho:string) {
  const ids=[...cabecalho.replace(/\r?\n[ \t]+/g," ").matchAll(/^message-id:[ \t]*(<[^\s<>@]{1,200}@[^\s<>@]{1,200}>)[ \t]*\r?$/gim)];
  return ids.length===1 ? ids[0][1] : null;
}
