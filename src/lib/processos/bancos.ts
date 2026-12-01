/**
 * Lista de bancos para os campos "Banco" dos processos (criar e editar).
 * Antes era texto livre/lista fixa e gerou cadastros repetidos ("Itau" e
 * "Itaú", "-"). A lista junta os bancos usuais com os já cadastrados, sem
 * repetir nomes que só mudam acento ou maiúsculas, e mantém o banco atual
 * do processo mesmo que esteja fora do padrão.
 */
export const BANCOS_PADRAO = ["Banco do Brasil", "Bradesco", "BRB", "Caixa", "Inter", "Itaú", "Santander", "Sicredi"];

const chave = (nome: string) => nome.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

export function opcoesBancos(cadastrados: string[], atual?: string | null): string[] {
  const porChave = new Map<string, string>();
  for (const nome of BANCOS_PADRAO) porChave.set(chave(nome), nome);
  for (const nome of cadastrados) {
    const k = chave(nome);
    if (!/[a-z0-9]/.test(k) || porChave.has(k)) continue;
    porChave.set(k, nome.trim());
  }
  const lista = [...porChave.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const a = atual?.trim();
  if (a && !lista.some((n) => n === a)) {
    // o atual pode ser uma grafia antiga ("Itau"): mostra como está, para não trocar sem querer
    lista.unshift(a);
  }
  return lista;
}
