/**
 * Relatório em PDF dos lançamentos (contas a pagar/receber) para mandar pelo WhatsApp:
 * resumo no topo e as contas agrupadas por situação. Montagem e PDF são funções puras.
 */
import { rgb } from "pdf-lib";
import { COR, Folha, LARGURA, MARGEM_X, type Celula, type OpcoesPdfTermo } from "@/lib/termo-entrega/pdf";
import { estadoExibicao, type EstadoExibicao } from "./selecao-lancamentos";

export type ItemRelatorio = {
  vencimento: string;
  descricao: string;
  pessoa: string | null;
  categoria: string | null;
  valorCentavos: number;
  pagoCentavos: number;
  estado: EstadoExibicao;
};

export type GrupoRelatorio = { chave: string; titulo: string; itens: ItemRelatorio[]; totalCentavos: number; rotuloTotal: string };

export type Relatorio = {
  titulo: string;
  periodo: string;
  filtros: string[];
  geradoEm: string;
  geradoPor: string;
  tipo: "despesa" | "receita";
  resumo: { rotulo: string; valorCentavos: number; destaque?: boolean }[];
  grupos: GrupoRelatorio[];
};

const centavos = (v: number | string) => Math.round(Number(v) * 100);

/** Agrupa na ordem que interessa a quem lê: vencidas, a vencer, parciais, pagas, canceladas. */
export function montarRelatorio(
  lancamentos: { id: string; descricao: string; valor: number | string; vencimento: string; status: string; recorrencia_id: string | null; financeiro_pessoas: { nome: string } | null; financeiro_categorias: { nome: string } | null }[],
  baixas: { lancamento_id: string; valor: number | string }[],
  o: { tipo: "despesa" | "receita"; hoje: string; titulo: string; periodo: string; filtros: string[]; geradoEm: string; geradoPor: string },
): Relatorio {
  const pago = new Map<string, number>();
  for (const b of baixas) pago.set(b.lancamento_id, (pago.get(b.lancamento_id) ?? 0) + centavos(b.valor));
  const itens: ItemRelatorio[] = lancamentos.map((l) => ({
    vencimento: l.vencimento,
    descricao: l.descricao,
    pessoa: l.financeiro_pessoas?.nome ?? null,
    categoria: l.financeiro_categorias?.nome ?? null,
    valorCentavos: centavos(l.valor),
    pagoCentavos: pago.get(l.id) ?? 0,
    estado: estadoExibicao(l, o.hoje),
  }));
  const aberto = (i: ItemRelatorio) => Math.max(0, i.valorCentavos - i.pagoCentavos);
  const pagas = o.tipo === "receita" ? "Recebidas" : "Pagas";
  const defs: { chave: string; titulo: string; filtro: (i: ItemRelatorio) => boolean; valor: (i: ItemRelatorio) => number; rotulo: string }[] = [
    { chave: "vencido", titulo: "Vencidas", filtro: (i) => i.estado === "vencido", valor: aberto, rotulo: "em aberto" },
    { chave: "aberto", titulo: "A vencer", filtro: (i) => i.estado === "pendente" || i.estado === "recorrente", valor: aberto, rotulo: "em aberto" },
    { chave: "parcial", titulo: o.tipo === "receita" ? "Recebidas em parte" : "Pagas em parte", filtro: (i) => i.estado === "pago_parcial", valor: aberto, rotulo: "falta" },
    { chave: "pago", titulo: pagas, filtro: (i) => i.estado === "pago", valor: (i) => i.pagoCentavos || i.valorCentavos, rotulo: o.tipo === "receita" ? "recebido" : "pago" },
    { chave: "cancelado", titulo: "Canceladas", filtro: (i) => i.estado === "cancelado", valor: (i) => i.valorCentavos, rotulo: "valor" },
  ];
  const grupos = defs
    .map((d) => {
      const lista = itens.filter(d.filtro);
      return { chave: d.chave, titulo: d.titulo, itens: lista, totalCentavos: lista.reduce((s, i) => s + d.valor(i), 0), rotuloTotal: d.rotulo };
    })
    .filter((g) => g.itens.length > 0);
  const total = (chave: string) => grupos.find((g) => g.chave === chave)?.totalCentavos ?? 0;
  const emAbertoTotal = total("vencido") + total("aberto") + total("parcial");
  const pagoTotal = itens.filter((i) => i.estado !== "cancelado").reduce((s, i) => s + i.pagoCentavos, 0);
  const resumo = [
    { rotulo: o.tipo === "receita" ? "A receber (em aberto)" : "A pagar (em aberto)", valorCentavos: emAbertoTotal, destaque: true },
    { rotulo: "Vencido", valorCentavos: total("vencido") },
    { rotulo: o.tipo === "receita" ? "Já recebido" : "Já pago", valorCentavos: pagoTotal },
    { rotulo: "Total da lista", valorCentavos: itens.filter((i) => i.estado !== "cancelado").reduce((s, i) => s + i.valorCentavos, 0) },
  ];
  return { titulo: o.titulo, periodo: o.periodo, filtros: o.filtros, geradoEm: o.geradoEm, geradoPor: o.geradoPor, tipo: o.tipo, resumo, grupos };
}

const moeda = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
const ROTULO_ESTADO: Partial<Record<EstadoExibicao, string>> = { recorrente: "recorrente", pago_parcial: "parcial" };

export async function gerarPdfRelatorioLancamentos(r: Relatorio, o: Pick<OpcoesPdfTermo, "timbrado" | "fontes">): Promise<Uint8Array> {
  const f = new Folha(122, 104);
  await f.iniciar({ timbrado: o.timbrado, fontes: o.fontes, assinaturas: [], marcaDagua: null });

  f.paragrafo(r.titulo, { tamanho: 15, negrito: true, cor: COR.vinho, depois: 2 });
  f.paragrafo(r.periodo, { tamanho: 10, cor: COR.cinza, depois: 2 });
  if (r.filtros.length) f.paragrafo(`Filtros: ${r.filtros.join(" · ")}`, { tamanho: 8.5, cor: COR.claro, depois: 2 });
  f.paragrafo(`Gerado em ${r.geradoEm}${r.geradoPor ? ` por ${r.geradoPor}` : ""}`, { tamanho: 8, cor: COR.claro, depois: 10 });

  // Resumo em quatro quadros lado a lado
  const largura = LARGURA / r.resumo.length;
  f.garantir(48);
  r.resumo.forEach((q, i) => {
    const x = MARGEM_X + i * largura;
    f.pagina.drawRectangle({ x: x + 2, y: f.y - 44, width: largura - 4, height: 44, color: q.destaque ? rgb(0.98, 0.94, 0.94) : COR.rotulo });
    f.escrever(q.rotulo, x + 9, f.y - 15, { tamanho: 7.5, cor: COR.cinza });
    f.escrever(moeda(q.valorCentavos), x + 9, f.y - 33, { tamanho: 11.5, fonte: f.negrito, cor: q.destaque ? COR.vinho : COR.tinta });
  });
  f.y -= 58;

  const L = [54, 175, 104, 86, LARGURA - 54 - 175 - 104 - 86];
  const pessoa = r.tipo === "receita" ? "Cliente" : "Fornecedor";
  const cab = () =>
    f.linha(
      [["Venc.", "esquerda"], ["Descrição", "esquerda"], [pessoa, "esquerda"], ["Categoria", "esquerda"], ["Valor", "centro"]].map(
        ([t, a]) => ({ linhas: [{ texto: t, negrito: true, cor: COR.cinza }], fundo: COR.rotulo, alinhar: a as "esquerda" | "centro" }),
      ),
      L,
      { tamanho: 7.8, padding: 5 },
    );

  if (!r.grupos.length) f.paragrafo("Nenhum lançamento com estes filtros.", { tamanho: 10, cor: COR.cinza });
  for (const g of r.grupos) {
    f.faixa(`${g.titulo.toUpperCase()} (${g.itens.length})`, 60);
    cab();
    for (const i of g.itens) {
      const extra = ROTULO_ESTADO[i.estado];
      const valor: Celula = {
        linhas: [
          { texto: moeda(i.valorCentavos), negrito: true },
          ...(i.estado === "pago_parcial" ? [{ texto: `pago ${moeda(i.pagoCentavos)}`, cor: COR.cinza }] : []),
          ...(extra && i.estado !== "pago_parcial" ? [{ texto: extra, cor: COR.claro }] : []),
        ],
        alinhar: "centro",
      };
      f.linha(
        [
          { linhas: [{ texto: dataBR(i.vencimento) }] },
          { linhas: [{ texto: i.descricao }] },
          { linhas: [{ texto: i.pessoa || "—", cor: COR.cinza }] },
          { linhas: [{ texto: i.categoria || "Sem categoria", cor: COR.cinza }] },
          valor,
        ],
        L,
        { tamanho: 7.8, padding: 5, aoQuebrar: cab },
      );
    }
    f.garantir(20);
    f.escrever(`Total ${g.rotuloTotal}: ${moeda(g.totalCentavos)}`, MARGEM_X + LARGURA - 4, f.y - 13, { tamanho: 9, fonte: f.negrito, alinhar: "direita" });
    f.y -= 26;
  }
  return f.doc.save();
}
