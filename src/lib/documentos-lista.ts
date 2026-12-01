/**
 * Pesquisa e filtro das listas de documentos com assinatura (autorizações de
 * venda, propostas de compra, termos de visita). Funções puras, só leitura.
 */
export type DocumentoFiltravel = {
  id: string;
  titulo: string;
  pessoa: string;
  detalhe: string;
  status: string;
};

export type FiltroStatusDocumento = "todos" | "pendente" | "assinado" | "cancelado";

const comparavel = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("pt-BR");

/** Todas as palavras (sem acento) em imóvel, pessoa ou detalhe, e a situação escolhida. */
export function filtrarDocumentos<T extends DocumentoFiltravel>(
  documentos: T[],
  termo: string,
  status: FiltroStatusDocumento,
): T[] {
  const palavras = comparavel(termo).split(/\s+/).filter(Boolean);
  return documentos.filter((d) => {
    if (status !== "todos" && d.status !== status) return false;
    if (!palavras.length) return true;
    const alvo = comparavel(`${d.titulo} ${d.pessoa} ${d.detalhe}`);
    return palavras.every((p) => alvo.includes(p));
  });
}

export function contarPorStatus(documentos: { status: string }[]): Record<FiltroStatusDocumento, number> {
  const c: Record<FiltroStatusDocumento, number> = { todos: documentos.length, pendente: 0, assinado: 0, cancelado: 0 };
  for (const d of documentos) if (d.status === "pendente" || d.status === "assinado" || d.status === "cancelado") c[d.status]++;
  return c;
}
