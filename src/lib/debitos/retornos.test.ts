import { expect, it } from "vitest";
import { confirmaUnidade } from "./resposta-automatica";
import { doPedido, assuntoDaResposta } from "./retornos";

const descricao = "Park Style\nBloco D, unidade 1009 (código DR-1009)";
const mensagem = "Olá, bom dia! Prezados, Conforme solicitado e analisado em nosso sistema, a Unidade DR-1009 não possuí pendências condominiais até a presente data. Atenciosamente, João de Oliveira Financeiro | BG Condomínios";
it("confirma a unidade pelo código integral, inclusive com acento em possuí",()=>{
  expect(confirmaUnidade(mensagem,descricao)).toBe(true);
  expect(confirmaUnidade("<p>Unidade DR-1009 n&atilde;o possui débitos em aberto.</p>",descricao)).toBe(true);
});
it.each([mensagem+" Exceto multa.", mensagem.replace("DR","AR"), mensagem.replace("não ",""), "<blockquote>"+mensagem+"</blockquote>",mensagem+"?", "Não há débitos.",mensagem+mensagem])("mantém textos ambíguos ou divergentes para revisão (%#)",texto=>{
  expect(confirmaUnidade(texto,descricao)).toBe(false);
});
it("não deduz código só pelo bloco e número",()=>{
  expect(confirmaUnidade(mensagem,"Bloco D, unidade 1009")).toBe(false);
  expect(assuntoDaResposta("Por gentileza, informar o bloco da unidade?",false)).toBe("Completar identificação");
});
it("separa conversas mesmo com remetente igual",()=>{
  const pedido={id:"1",codigo_resposta:"67d30f09ecb3a837",enviado_em:"2026-12-11",status:"enviado"};
  const retorno={solicitacao_id:"1",assunto:"RE: pedido [VITRAL:67d30f09ecb3a837]",recebido_em:"2026-12-14"};
  expect(doPedido(pedido,retorno)).toBe(true);
  expect(doPedido(pedido,{...retorno,assunto:"Boleto"})).toBe(false);
  expect(doPedido(pedido,{...retorno,solicitacao_id:"2"})).toBe(false);
});

import { idInternet } from "./retornos";
it("usa o identificador da mensagem recebida e rejeita identificadores ambíguos",()=>{
  expect(idInternet("From: a@b.com\r\nMessage-ID: <123@b.com>\r\nSubject: teste")).toBe("<123@b.com>");
  expect(idInternet("Message-ID: <1@b>\nMessage-ID: <2@b>")).toBeNull();
  expect(idInternet("In-Reply-To: <1@b>")).toBeNull();
});
