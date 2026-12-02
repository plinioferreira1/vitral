import { acessoNegociacoes, carregarNegociacoes, nomesComplementares, opcoesNegociacoes } from "../dados";
import { SITUACAO_LABEL } from "@/lib/negociacoes/regras";
import { descreverFluxo, formasUsadas, lerFluxo, resumoFluxo } from "@/lib/negociacoes/fluxo";

export const dynamic = "force-dynamic";

/** Exportação somente leitura, respeitando o tenant e as permissões da tela de negociações. */
export async function GET() {
  const s = await acessoNegociacoes();
  const [lista, opcoes] = await Promise.all([
    carregarNegociacoes(s.supabase, s.tenantId),
    opcoesNegociacoes(s.supabase, s.tenantId),
  ]);
  const nomes = await nomesComplementares(s.supabase, s.tenantId, lista, opcoes);
  const responsaveis = new Map(nomes.responsaveis.map(u => [u.id, u.nome]));
  const corretores = new Map(nomes.corretores.map(c => [c.id, c.nome]));
  const colunas = [
    "Cliente", "Imóvel", "Código SAN", "Valor proposto", "Situação",
    "Abertura", "Previsão de fechamento", "Próximo contato", "Próxima ação",
    "Corretor", "Responsável", "Telefone", "Vendedor", "Motivo de perda",
    "Formas de pagamento", "Fluxo de pagamento", "Soma do fluxo"
  ];
  function campo(valor: unknown): string {
    let s = String(valor ?? "").replace(/\r\n?/g, " ").replace(/\n/g, " ");
    // Impede execução de fórmulas ao abrir CSV no Excel/Sheets.
    if (/^[\s\x00-\x1f]*[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  const linhas = lista.map(n => [
    n.cliente_nome, n.imovel_endereco, n.codigo_san, n.valor,
    SITUACAO_LABEL[n.situacao as keyof typeof SITUACAO_LABEL] ?? n.situacao,
    n.data_abertura, n.previsao_fechamento, n.data_acompanhamento,
    n.proxima_acao, n.corretor_id ? corretores.get(n.corretor_id) : "",
    responsaveis.get(n.responsavel_id), n.telefone, n.vendedor_nome, n.motivo_perda,
    ...(() => {
      const fluxo = lerFluxo(n.fluxo_pagamento);
      return fluxo.length
        ? [formasUsadas(fluxo).join(", "), descreverFluxo(fluxo), (resumoFluxo(fluxo, 0).total / 100).toFixed(2)]
        : ["", "", ""];
    })(),
  ]);
  const csv = "\uFEFF" + [colunas, ...linhas].map(l => l.map(campo).join(";")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="negociacoes-vitral.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
