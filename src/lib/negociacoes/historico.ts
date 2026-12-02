/**
 * Leitura do histórico de uma negociação (`vendas_negociacao_eventos`).
 *
 * O banco guarda, a cada gravação, o retrato completo antes e depois
 * (`dados.antes` / `dados.depois`). Aqui transformamos esses retratos numa
 * lista de mudanças legível — assim a evolução do valor (propostas e
 * contrapropostas), do próximo contato e dos responsáveis fica visível sem
 * abrir JSON. Função pura, só leitura: não altera nenhum dado.
 */

import { descreverFluxo, lerFluxo } from "./fluxo";

type Retrato = Record<string, unknown>;

export type Mudanca = {
  campo: string;
  rotulo: string;
  antes: string;
  depois: string;
};

export type EventoLegivel = {
  titulo: string;
  tipo: "cadastro" | "edicao" | "valor" | "conversao" | "perda" | "outro";
  mudancas: Mudanca[];
  resumo?: string;
};

const ROTULOS: Record<string, string> = {
  valor: "Valor",
  cliente_nome: "Cliente",
  telefone: "Telefone",
  vendedor_nome: "Vendedor",
  codigo_san: "Código SAN",
  imovel_endereco: "Imóvel",
  corretor_id: "Corretor",
  responsavel_id: "Responsável",
  data_abertura: "Abertura",
  previsao_fechamento: "Previsão de fechamento",
  proxima_acao: "Próxima ação",
  data_acompanhamento: "Próximo contato",
  fluxo_pagamento: "Fluxo de pagamento",
  observacoes: "Observações",
};
/** Ordem de exibição: o que mais importa na negociação vem primeiro. */
const ORDEM = Object.keys(ROTULOS);

function ehRetrato(v: unknown): v is Retrato {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

const moeda = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n)
    ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    : "—";
};
const data = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)
    ? v.slice(0, 10).split("-").reverse().join("/")
    : "—";

function formatar(
  campo: string,
  v: unknown,
  nomes: (campo: string, id: string) => string | undefined,
): string {
  if (campo === "fluxo_pagamento") return descreverFluxo(lerFluxo(v));
  if (v === null || v === undefined || v === "") return "—";
  if (campo === "valor") return moeda(v);
  if (["data_abertura", "previsao_fechamento", "data_acompanhamento"].includes(campo))
    return data(v);
  if (campo === "corretor_id" || campo === "responsavel_id")
    return nomes(campo, String(v)) ?? "Cadastro anterior";
  const texto = String(v);
  return texto.length > 160 ? `${texto.slice(0, 157)}…` : texto;
}

function igual(campo: string, a: unknown, b: unknown) {
  if (campo === "fluxo_pagamento") return JSON.stringify(lerFluxo(a)) === JSON.stringify(lerFluxo(b));
  const vazio = (v: unknown) => v === null || v === undefined || v === "";
  if (vazio(a) && vazio(b)) return true;
  if (campo === "valor") return Number(a) === Number(b);
  return String(a ?? "") === String(b ?? "");
}

export function lerEvento(
  acao: string,
  dados: unknown,
  nomes: (campo: string, id: string) => string | undefined = () => undefined,
): EventoLegivel {
  const d = ehRetrato(dados) ? dados : {};
  if (acao === "Conversão em processo")
    return { titulo: "Venda fechada e processo criado", tipo: "conversao", mudancas: [] };
  if (acao === "Perda") {
    const motivo = typeof d.motivo === "string" ? d.motivo : "";
    return {
      titulo: "Negociação marcada como perdida",
      tipo: "perda",
      mudancas: [],
      resumo: motivo ? `Motivo: ${motivo}` : undefined,
    };
  }
  const antes = ehRetrato(d.antes) ? d.antes : null;
  const depois = ehRetrato(d.depois) ? d.depois : null;
  if (acao === "Cadastro" || (!antes && depois)) {
    const valor = depois && Number(depois.valor) > 0 ? moeda(depois.valor) : null;
    return {
      titulo: "Negociação cadastrada",
      tipo: "cadastro",
      mudancas: [],
      resumo: valor ? `Valor inicial: ${valor}` : undefined,
    };
  }
  if (!antes || !depois) return { titulo: acao, tipo: "outro", mudancas: [] };
  const mudancas = ORDEM.filter((campo) => !igual(campo, antes[campo], depois[campo])).map(
    (campo) => ({
      campo,
      rotulo: ROTULOS[campo],
      antes: formatar(campo, antes[campo], nomes),
      depois: formatar(campo, depois[campo], nomes),
    }),
  );
  const mudouValor = mudancas.some((m) => m.campo === "valor");
  return {
    titulo: mudouValor
      ? "Valor da negociação alterado"
      : mudancas.length
        ? "Dados atualizados"
        : "Gravação sem alterações",
    tipo: mudouValor ? "valor" : "edicao",
    mudancas,
  };
}

/**
 * Evolução do valor ao longo do tempo (do mais antigo ao mais recente), a
 * partir dos eventos. Útil para enxergar propostas e contrapropostas.
 */
export function evolucaoDoValor(
  eventos: { acao: string; criado_em: string; dados: unknown }[],
): { em: string; valor: number }[] {
  const pontos: { em: string; valor: number }[] = [];
  const ordenados = [...eventos].sort((a, b) => a.criado_em.localeCompare(b.criado_em));
  for (const e of ordenados) {
    const d = ehRetrato(e.dados) ? e.dados : {};
    const depois = ehRetrato(d.depois) ? d.depois : null;
    if (!depois) continue;
    const valor = Number(depois.valor);
    if (!Number.isFinite(valor) || valor <= 0) continue;
    if (pontos.length && pontos[pontos.length - 1].valor === valor) continue;
    pontos.push({ em: e.criado_em, valor });
  }
  return pontos;
}
