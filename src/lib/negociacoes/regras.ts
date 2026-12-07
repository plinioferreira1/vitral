import type { Database } from "@/lib/database.types";
import { FUSO_BR } from "@/lib/data-br";

export type Negociacao =
  Database["public"]["Tables"]["vendas_negociacoes"]["Row"];
export const SITUACAO_LABEL = {
  em_andamento: "Em andamento",
  convertida: "Convertida",
  perdida: "Perdida",
};
export type FiltroNegociacoes =
  "em_andamento" | "novas" | "convertida" | "perdida" | "todas";
export function filtroNegociacoes(valor: unknown): FiltroNegociacoes {
  return valor === "novas" ||
    valor === "convertida" ||
    valor === "perdida" ||
    valor === "todas"
    ? valor
    : "em_andamento";
}
export type FiltroAcompanhamento = "todos" | "vencidas" | "hoje" | "sem_data";
export function filtroAcompanhamento(valor: unknown): FiltroAcompanhamento {
  return valor === "vencidas" || valor === "hoje" || valor === "sem_data" ? valor : "todos";
}
/** Classificação operacional baseada em datas ISO locais, sem interpretação UTC. */
export function classificarAcompanhamento(
  n: Pick<Negociacao, "situacao" | "data_acompanhamento">,
  hoje: string,
): FiltroAcompanhamento {
  if (n.situacao !== "em_andamento") return "todos";
  if (!n.data_acompanhamento) return "sem_data";
  if (n.data_acompanhamento < hoje) return "vencidas";
  if (n.data_acompanhamento === hoje) return "hoje";
  return "todos";
}
export function filtrarAcompanhamento(
  lista: Negociacao[], filtro: FiltroAcompanhamento, hoje: string,
) {
  return filtro === "todos" ? lista : lista.filter(n => classificarAcompanhamento(n, hoje) === filtro);
}
export function mesValido(valor: unknown, padrao: string): string {
  return typeof valor === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(valor) &&
    valor.slice(0, 4) >= "2000" &&
    valor.slice(0, 4) <= "2100"
    ? valor
    : padrao;
}
export function mesDoInstante(valor: string | null): string | null {
  if (!valor) return null;
  return new Date(valor)
    .toLocaleDateString("sv-SE", { timeZone: FUSO_BR })
    .slice(0, 7);
}
export function filtrarNegociacoes(
  lista: Negociacao[],
  filtro: FiltroNegociacoes,
  mes: string,
) {
  return lista.filter(
    (n) =>
      filtro === "todas" ||
      (filtro === "em_andamento"
        ? n.situacao === filtro
        : filtro === "novas"
          ? n.data_abertura.slice(0, 7) === mes
          : n.situacao === filtro && mesDoInstante(n.encerrada_em) === mes),
  );
}
export function metricasNegociacoes(lista: Negociacao[], mes: string) {
  const abertas = lista.filter((n) => n.situacao === "em_andamento");
  const novas = filtrarNegociacoes(lista, "novas", mes);
  const convertidas = filtrarNegociacoes(lista, "convertida", mes);
  const perdidas = filtrarNegociacoes(lista, "perdida", mes);
  const somar = (ns: Negociacao[]) =>
    ns.reduce((s, n) => s + Math.round(n.valor * 100), 0) / 100;
  const encerradas = convertidas.length + perdidas.length;
  return {
    abertas: abertas.length,
    novas: novas.length,
    convertidas: convertidas.length,
    perdidas: perdidas.length,
    valorAberto: somar(abertas),
    valorConvertido: somar(convertidas),
    valorPerdido: somar(perdidas),
    taxa: encerradas ? (convertidas.length / encerradas) * 100 : null,
  };
}
export function podeEditarNegociacoes(nivel: string, temVenda: boolean) {
  return (
    temVenda &&
    ["diretor", "gerente", "supervisor", "gerente_locacao"].includes(nivel)
  );
}
export function validarCadastro(
  d: {
    cliente_nome: string;
    imovel_endereco: string;
    valor: number;
    data_abertura: string;
    previsao_fechamento: string;
    data_acompanhamento: string;
    responsavel_id: string;
  },
  hoje: string,
): string | null {
  if (!d.cliente_nome.trim() || d.cliente_nome.length > 200)
    return "Informe o cliente (até 200 caracteres).";
  if (!d.imovel_endereco.trim() || d.imovel_endereco.length > 500)
    return "Informe o imóvel (até 500 caracteres).";
  if (!Number.isFinite(d.valor) || d.valor < 0 || d.valor > 999999999999.99)
    return "Informe um valor válido.";
  const dataValida = (data: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(data) &&
    !Number.isNaN(Date.parse(data)) &&
    new Date(data).toISOString().slice(0, 10) === data;
  if (!dataValida(d.data_abertura) || d.data_abertura > hoje)
    return "Informe uma data de abertura válida, até hoje.";
  if (
    [d.previsao_fechamento, d.data_acompanhamento].some(
      (data) => data && !dataValida(data),
    )
  )
    return "Confira as datas de previsão e acompanhamento.";
  if (!d.responsavel_id) return "Escolha o responsável.";
  return null;
}

/* ------------------------------------------------------------------ *
 * Pesquisa, ordenação e apoio ao acompanhamento (somente leitura).    *
 * Nada aqui altera critérios de conversão, VGV ou comissões.         *
 * ------------------------------------------------------------------ */

/** Texto sem acento, minúsculo e com espaços simples, para comparar e pesquisar. */
export function textoComparavel(texto: string | null | undefined): string {
  return (texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/\s+/g, " ")
    .trim();
}

const soDigitos = (texto: string | null | undefined) =>
  (texto ?? "").replace(/\D/g, "");

/**
 * Pesquisa por todas as palavras (sem acento) em cliente, imóvel, código SAN,
 * telefone, vendedor, próxima ação e nomes do responsável e do corretor.
 */
export function pesquisarNegociacoes(
  lista: Negociacao[],
  termo: string,
  nomes: {
    responsavel?: (id: string) => string | undefined;
    corretor?: (id: string) => string | undefined;
  } = {},
): Negociacao[] {
  const palavras = textoComparavel(termo).split(" ").filter(Boolean);
  if (!palavras.length) return lista;
  return lista.filter((n) => {
    const alvo = textoComparavel(
      [
        n.cliente_nome,
        n.imovel_endereco,
        n.codigo_san,
        n.vendedor_nome,
        n.proxima_acao,
        n.telefone,
        nomes.responsavel?.(n.responsavel_id),
        n.corretor_id ? nomes.corretor?.(n.corretor_id) : "",
      ].join(" "),
    );
    const digitos = soDigitos(n.telefone);
    return palavras.every(
      (p) =>
        alvo.includes(p) ||
        (/^\d{4,}$/.test(p) && digitos.includes(p)),
    );
  });
}

export type OrdemNegociacoes =
  | "acompanhamento"
  | "valor"
  | "abertura"
  | "cliente";
export const ORDEM_LABEL: Record<OrdemNegociacoes, string> = {
  acompanhamento: "Próximo contato (atrasados primeiro)",
  valor: "Maior valor",
  abertura: "Abertura mais recente",
  cliente: "Cliente (A–Z)",
};
export function ordemNegociacoes(valor: unknown): OrdemNegociacoes {
  return valor === "valor" || valor === "abertura" || valor === "cliente"
    ? valor
    : "acompanhamento";
}
/** Ordena sem mutar a lista recebida. Empates caem pela abertura mais recente. */
export function ordenarNegociacoes(
  lista: Negociacao[],
  ordem: OrdemNegociacoes,
): Negociacao[] {
  const desempate = (a: Negociacao, b: Negociacao) =>
    b.data_abertura.localeCompare(a.data_abertura) || a.id.localeCompare(b.id);
  const comparar: Record<
    OrdemNegociacoes,
    (a: Negociacao, b: Negociacao) => number
  > = {
    // Encerradas não têm próximo contato: vão para o fim.
    acompanhamento: (a, b) => {
      const chave = (n: Negociacao) =>
        n.situacao !== "em_andamento"
          ? "9999-12-31~"
          : (n.data_acompanhamento ?? "9999-12-31");
      return chave(a).localeCompare(chave(b)) || desempate(a, b);
    },
    valor: (a, b) => b.valor - a.valor || desempate(a, b),
    abertura: desempate,
    cliente: (a, b) =>
      a.cliente_nome.localeCompare(b.cliente_nome, "pt-BR", {
        sensitivity: "base",
      }) || desempate(a, b),
  };
  return [...lista].sort(comparar[ordem]);
}

/** Diferença em dias entre duas datas ISO (AAAA-MM-DD), sem fuso. */
export function diasEntre(de: string, ate: string): number {
  const ms = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  return Math.round((ms(ate) - ms(de)) / 86_400_000);
}
/** Soma dias a uma data ISO (AAAA-MM-DD), sem fuso. */
export function somarDias(data: string, dias: number): string {
  const d = new Date(
    Date.UTC(+data.slice(0, 4), +data.slice(5, 7) - 1, +data.slice(8, 10) + dias),
  );
  return d.toISOString().slice(0, 10);
}

/** Frase curta sobre o próximo contato, para listas e resumo. */
export function descreverAcompanhamento(
  n: Pick<Negociacao, "situacao" | "data_acompanhamento">,
  hoje: string,
): { texto: string; tom: "atrasado" | "hoje" | "sem_data" | "futuro" | "encerrada" } {
  if (n.situacao !== "em_andamento") return { texto: "Encerrada", tom: "encerrada" };
  if (!n.data_acompanhamento) return { texto: "Sem próximo contato", tom: "sem_data" };
  const dias = diasEntre(hoje, n.data_acompanhamento);
  const data = n.data_acompanhamento.split("-").reverse().join("/");
  if (dias < 0)
    return {
      texto: `Atrasado há ${-dias} ${dias === -1 ? "dia" : "dias"} (${data})`,
      tom: "atrasado",
    };
  if (dias === 0) return { texto: "Hoje", tom: "hoje" };
  if (dias === 1) return { texto: `Amanhã (${data})`, tom: "futuro" };
  return { texto: `Em ${dias} dias (${data})`, tom: "futuro" };
}

/**
 * Negociações EM ANDAMENTO que parecem a mesma oportunidade: mesmo código SAN
 * ou mesmo cliente (sem acento/maiúsculas/espaços). O imóvel não entra na
 * comparação porque costuma ser escrito de jeitos diferentes ("Loja 62 -
 * Mirante Center" × endereço da matrícula) — foi assim que passou um
 * cadastro duplicado em 12/2026. Só avisa — não bloqueia.
 */
export function possiveisDuplicidades(
  lista: Pick<
    Negociacao,
    "id" | "situacao" | "cliente_nome" | "imovel_endereco" | "codigo_san"
  >[],
  dados: {
    id?: string;
    cliente_nome: string;
    imovel_endereco: string;
    codigo_san?: string;
  },
) {
  const cliente = textoComparavel(dados.cliente_nome);
  const imovel = textoComparavel(dados.imovel_endereco);
  const san = textoComparavel(dados.codigo_san);
  return lista.filter((n) => {
    if (n.situacao !== "em_andamento" || n.id === dados.id) return false;
    if (san && textoComparavel(n.codigo_san) === san) return true;
    if (cliente && textoComparavel(n.cliente_nome) === cliente) return true;
    return !!imovel && textoComparavel(n.imovel_endereco) === imovel;
  });
}

/**
 * O que ainda falta para "Fechar venda e criar processo". Espelha as
 * exigências já aplicadas pela função do banco (vendedor, valor positivo e
 * modelo ativo de Vendas) — não cria critério novo.
 */
export function pendenciasConversao(
  n: Pick<Negociacao, "vendedor_nome" | "valor">,
  temModelo: boolean,
): string[] {
  const faltas: string[] = [];
  if (!n.vendedor_nome.trim()) faltas.push("Informar o vendedor");
  if (!(n.valor > 0)) faltas.push("Informar o valor da venda (maior que zero)");
  if (!temModelo) faltas.push("Cadastrar um modelo ativo de Vendas em Configurações");
  return faltas;
}

/** Link do WhatsApp para telefones brasileiros (10 ou 11 dígitos, com ou sem 55). */
export function linkWhatsApp(telefone: string | null | undefined): string | null {
  let d = soDigitos(telefone);
  if (d.length === 12 || d.length === 13) {
    if (!d.startsWith("55")) return null;
    d = d.slice(2);
  }
  if (d.length !== 10 && d.length !== 11) return null;
  return `https://wa.me/55${d}`;
}
