/**
 * Edição da linha do tempo de um processo ("Editar linha do tempo"):
 * reordenar, renomear, incluir e tirar etapas — inclusive várias
 * intermediárias numeradas. Funções puras; a gravação fica na rota
 * `/processos/[id]/linha-tempo`.
 */

export const LIMITE_NOME_ETAPA = 80;
export const LIMITE_ETAPAS = 40;

export type EtapaExistente = { id: string; nome: string; status: string };
export type ItemPedido = { id?: string | null; nome: string };

export type PlanoLinhaTempo = {
  /** etapas que continuam, com a nova ordem e o nome (renomeia quando mudou) */
  manter: { id: string; nome: string; ordem: number; renomear: boolean }[];
  criar: { nome: string; ordem: number }[];
  remover: string[];
};

const chave = (nome: string) =>
  nome.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[–—-]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();

export function limparNomeEtapa(nome: string): string {
  return String(nome ?? "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Confere o pedido contra as etapas atuais do processo e devolve o que
 * gravar. Regras: nome obrigatório (até 80 caracteres), sem nomes
 * repetidos, só ids deste processo, etapa concluída não sai, ao menos uma
 * etapa e no máximo 40.
 */
export function planejarLinhaTempo(existentes: EtapaExistente[], pedido: ItemPedido[]): { ok: true; plano: PlanoLinhaTempo } | { ok: false; erro: string } {
  if (!Array.isArray(pedido) || pedido.length === 0) return { ok: false, erro: "A linha do tempo precisa ter pelo menos uma etapa." };
  if (pedido.length > LIMITE_ETAPAS) return { ok: false, erro: `Use no máximo ${LIMITE_ETAPAS} etapas.` };
  const porId = new Map(existentes.map((e) => [e.id, e]));
  const vistos = new Set<string>();
  const idsUsados = new Set<string>();
  const plano: PlanoLinhaTempo = { manter: [], criar: [], remover: [] };

  for (const [i, item] of pedido.entries()) {
    const nome = limparNomeEtapa(item?.nome ?? "");
    if (!nome) return { ok: false, erro: "Dê um nome para todas as etapas." };
    if (nome.length > LIMITE_NOME_ETAPA) return { ok: false, erro: `O nome "${nome.slice(0, 30)}…" passa de ${LIMITE_NOME_ETAPA} caracteres.` };
    const k = chave(nome);
    if (vistos.has(k)) return { ok: false, erro: `Há duas etapas chamadas "${nome}". Numere ou mude o nome de uma delas.` };
    vistos.add(k);
    const ordem = i + 1;
    if (item.id) {
      const atual = porId.get(item.id);
      if (!atual || idsUsados.has(item.id)) return { ok: false, erro: "A linha do tempo mudou. Atualize a página e tente de novo." };
      idsUsados.add(item.id);
      plano.manter.push({ id: item.id, nome, ordem, renomear: nome !== atual.nome });
    } else {
      plano.criar.push({ nome, ordem });
    }
  }

  for (const e of existentes) {
    if (idsUsados.has(e.id)) continue;
    if (e.status === "concluida") return { ok: false, erro: `"${e.nome}" já foi concluída e não pode sair da linha do tempo. Reabra a etapa antes, se precisar.` };
    plano.remover.push(e.id);
  }
  return { ok: true, plano };
}

/** Próximo nome de intermediária numerada: "Intermediária – Parcela 01", "… 02"… */
export function proximaIntermediaria(nomes: string[]): string {
  let maior = 0;
  for (const n of nomes) {
    const m = chave(n).match(/intermediaria\b.*?(\d{1,2})/);
    if (m) maior = Math.max(maior, Number(m[1]));
  }
  return `Intermediária – Parcela ${String(maior + 1).padStart(2, "0")}`;
}

/** Sugestões rápidas para incluir (só as que ainda não estão na linha do tempo, exceto a intermediária, que numera). */
export const SUGESTOES_ETAPA = ["Pagamento do Sinal", "Trâmites Bancários", "Escritura", "Registro", "Liberação de Recursos Bancários", "Entrega de Chaves", "Averbação na Matrícula"];

export function sugestoesDisponiveis(nomes: string[]): string[] {
  const usados = new Set(nomes.map(chave));
  return [proximaIntermediaria(nomes), ...SUGESTOES_ETAPA.filter((s) => !usados.has(chave(s)))];
}
