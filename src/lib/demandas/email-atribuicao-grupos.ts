export type ItemFilaAtribuicao = { tenant_id: string; destinatario_id: string };
/** Não mesclar atribuições de colaboradores nem de empresas diferentes. */
export function agruparAtribuicoesPorDestinatario<T extends ItemFilaAtribuicao>(itens: T[]): T[][] {
  const grupos = new Map<string, T[]>();
  for (const item of itens) {
    const chave = item.tenant_id + ":" + item.destinatario_id;
    const lista = grupos.get(chave) ?? [];
    lista.push(item);
    grupos.set(chave, lista);
  }
  return [...grupos.values()];
}
export function assuntoAtribuicoes(itens: { titulo: string }[]): string {
  if (itens.length === 1) return "Nova demanda no VITRAL: " + itens[0].titulo;
  return itens.length + " novas demandas no VITRAL";
}
