import { createHash } from "node:crypto";

export function codigoUnidadeResposta(codigo: string, verificacaoId: string) {
  return createHash("sha256").update(codigo + ":" + verificacaoId).digest("hex").slice(0, 12);
}

/** Só um retorno estruturado completo. Texto livre, citações e mensagens mistas vão para revisão. */
export function lerConfirmacaoCondominio(conteudo: string, competencia: string): string[] {
  const texto = conteudo
    .replace(/<meta\b[^>]*>/gi, "")
    .replace(/<\/?(?:div|p|span|html|body)\b[^>]*>/gi, tag => /^<\/(?:div|p)>$/i.test(tag) ? "\n" : "")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/&nbsp;/gi, " ").normalize("NFC");
  const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const [ano, mes] = competencia.split("-");
  if (!linhas.length || linhas.length > 100) return [];
  const codigos = linhas.map(linha => {
    const resposta = linha.match(/^([a-f0-9]{12})\s*\|\s*(\d{2}\/\d{4})\s*\|\s*sem débitos$/i);
    return resposta?.[2] === mes + "/" + ano ? resposta[1].toLowerCase() : null;
  });
  return codigos.every((c): c is string => c !== null) && new Set(codigos).size === codigos.length ? codigos : [];
}

/** Exige o identificador completo enviado no pedido e uma declaração integral, sem ressalvas. */
export function confirmaUnidade(conteudo: string, descricao: string) {
  const codigo = descricao.match(/\(código ([a-z]{1,6}-\d{1,8})\)/i)?.[1];
  if (!codigo || !/\b(?:unidade|apartamento|sala|loja) \d+ \(código /i.test(descricao)
    || conteudo.length > 12000 || /blockquote|_quote|zmail_extra|<s\b|<del\b/i.test(conteudo)) return false;
  const texto = conteudo.replace(/<\/?(?:div|p|span|html|body|br|strong|b|font)\b[^>]*>/gi," ")
    .replace(/&nbsp;/gi," ").replace(/&([aeiou])(?:acute|tilde|circ);/gi,"$1")
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();
  const frase = texto.replace(/^(?:ola,? )?(?:bom dia! |boa tarde! |boa noite! )?(?:prezados, )?(?:conforme solicitado e analisado em nosso sistema, )?(?:a )?/,"");
  const unidade = frase.match(/^unidade ([a-z]{1,6}-\d{1,8}) nao possui (?:pendencias condominiais|debitos em aberto)(?: ate a presente data)?\.(?: atenciosamente, [a-z]{2,20}(?: (?:de |da |dos )?[a-z]{2,20}){0,2} financeiro \| [a-z]{2,20} condominios)?$/);
  return unidade?.[1] === codigo.toLowerCase() && descricao.match(/\b(?:unidade|apartamento|sala|loja) (\d+) \(código /i)?.[1] === codigo.split("-")[1];
}
