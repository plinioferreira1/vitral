/**
 * Cadastro explícito de corretor/indicador a partir de um nome digitado.
 * Antes, campos de texto livre criavam um cadastro a cada nome novo (inclusive
 * "ww" e "wwww" digitados por engano). Agora só se cria quando a pessoa escolhe
 * "Cadastrar novo", com nome válido, e nome igual a um existente reaproveita o
 * cadastro em vez de duplicar. Funções puras.
 */

/** Sem acento, minúsculo, espaços simples — para comparar nomes. */
export function normalizarNomeCorretor(nome: string): string {
  return nome.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("pt-BR").replace(/\s+/g, " ").trim();
}

/** Mensagem de erro, ou null quando o nome pode virar um cadastro novo. */
export function validarNomeNovoCorretor(nome: string): string | null {
  const limpo = nome.replace(/\s+/g, " ").trim();
  if (limpo.length > 120) return "O nome do corretor/indicador pode ter até 120 caracteres.";
  const letras = normalizarNomeCorretor(limpo).replace(/[^a-z]/g, "");
  if (letras.length < 3) return "Informe o nome do corretor/indicador (pelo menos 3 letras).";
  if (new Set(letras).size < 2) return "Confira o nome do corretor/indicador: parece digitado por engano.";
  return null;
}

/** Cadastro existente com o mesmo nome (sem acento/maiúsculas), se houver. */
export function acharCorretorPorNome<T extends { id: string; nome: string }>(lista: T[], nome: string): T | null {
  const alvo = normalizarNomeCorretor(nome);
  return lista.find((c) => normalizarNomeCorretor(c.nome) === alvo) ?? null;
}
