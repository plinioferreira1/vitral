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
