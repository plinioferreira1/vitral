import { codigoUnidadeResposta } from "./resposta-automatica";
import { montarMensagem, type UnidadeSolicitacao } from "./regras";

/** A prévia e o envio usam o mesmo texto. Os códigos só são emitidos no disparo. */
export function pedidoEmail(modelo:string|null, assunto:string|null, unidades:UnidadeSolicitacao[],
  competencia:string, administradora:string, codigo?:string, lembrete=false) {
  const periodo=competencia.slice(5,7)+"/"+competencia.slice(0,4);
  const m=montarMensagem(modelo,assunto,{unidades,competencia,administradora});
  const titulo=(lembrete?"Lembrete — ":"")+m.assunto+" · "+periodo;
  const linhas=unidades.map((u,i)=>{
    const id=codigo?codigoUnidadeResposta(codigo,u.verificacaoId):"[código "+(i+1)+"]";
    const nome=[u.condominioNome||u.imovel,u.bloco&&"Bloco "+u.bloco,u.unidade].filter(Boolean).join(" · ");
    return nome+"\n"+id+" | "+periodo+" | SEM DÉBITOS";
  });
  const texto=(lembrete?"Retomamos a consulta abaixo. Se já tiver respondido, por favor desconsidere este lembrete.\n\n":"")+
    m.texto+"\n\nComo responder\nMantenha o assunto deste e-mail. Se não houver pendências, copie apenas as linhas iniciadas pelo código das unidades conferidas. Se houver débitos ou dúvidas, indique a unidade e descreva a situação em texto livre.\n\n"+linhas.join("\n\n");
  return {assunto:titulo,texto};
}
