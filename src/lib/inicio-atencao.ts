import { classificarAcompanhamento, type Negociacao } from "@/lib/negociacoes/regras";
import type { CardPrazo } from "@/components/kanban-processos";

/** Apenas prazos vencidos ou dentro dos próximos 7 dias. A ordem recebida já é cronológica. */
export function prazosUrgentes<T extends Pick<CardPrazo, "cor">>(cards: T[], limite = 4) {
  const urgentes = cards.filter((card) => card.cor === "vermelho" || card.cor === "amarelo");
  return {
    itens: urgentes.slice(0, limite),
    total: urgentes.length,
    vencidos: urgentes.filter((card) => card.cor === "vermelho").length,
    vencidosOcultos: urgentes.slice(limite).filter((card) => card.cor === "vermelho").length,
    ocultos: Math.max(0, urgentes.length - limite),
  };
}

/** Reutiliza a classificação de acompanhamento do próprio ResumoNegociacoes. */
export function negociacoesUrgentes<T extends Pick<Negociacao, "situacao" | "data_acompanhamento">>(
  lista: T[], hoje: string,
) {
  return lista.filter((negociacao) => {
    const situacao = classificarAcompanhamento(negociacao, hoje);
    return situacao === "vencidas" || situacao === "hoje";
  }).sort((a, b) =>
    (a.data_acompanhamento ?? "").localeCompare(b.data_acompanhamento ?? "")
  );
}

export function financeirosUrgentes<T extends { quantidade: number }>(itens: T[]) {
  return itens.filter((item) => item.quantidade > 0);
}

export function totalAtencao(contagens: {
  prazos: number;
  financeiro: number;
  debitos: number;
  negociacoes: number;
  tarefas: number;
}) {
  return Object.values(contagens).reduce((acumulado, valor) => acumulado + valor, 0);
}
