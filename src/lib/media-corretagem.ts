import type { ComissaoConferidaVgc } from "./vgc-empresa";
import type { VendaVgv } from "./vgv-empresa";

type Contrato = { id: string; vendaCentavos: number; comissaoCentavos: number };

export type RateioCorretagem = { processo_id: string; valor_previsto: number | string | null };

/**
 * Contratos das vendas com comissão lançada no processo (desde 02/11/2026):
 * comissão integral = soma de todos os beneficiários (inclusive parceiros e
 * externos) ÷ valor da venda. Só vendas do ano, ativas e com valor.
 */
export function contratosDeRateios(ano: number, vendas: readonly VendaVgv[], rateios: readonly RateioCorretagem[], foraDoAno: readonly string[] = []) {
  const excluidos = new Set(foraDoAno);
  const porVenda = new Map(vendas.map(v => [v.id, v]));
  const somas = new Map<string, number>();
  for (const r of rateios) somas.set(r.processo_id, (somas.get(r.processo_id) ?? 0) + Math.round(Number(r.valor_previsto ?? 0) * 100));
  const contratos: { id: string; vendaCentavos: number; comissaoCentavos: number }[] = [];
  for (const [processoId, comissaoCentavos] of somas) {
    const v = porVenda.get(processoId);
    if (!v || excluidos.has(v.id) || v.categoria !== "venda" || v.status === "cancelado" || !v.data_criacao.startsWith(`${ano}-`)) continue;
    const vendaCentavos = Math.round(Number(v.valor_total ?? 0) * 100);
    if (vendaCentavos <= 0 || comissaoCentavos <= 0 || comissaoCentavos > vendaCentavos) continue;
    contratos.push({ id: processoId, vendaCentavos, comissaoCentavos });
  }
  return contratos;
}

/** Média simples dos percentuais efetivos dos contratos, incluindo parceiros.
 * `doProcesso` traz as vendas com comissão lançada no processo; quem as passa
 * já tirou da base auditada (`comissoes`) as mesmas vendas, para não contar duas vezes.
 */
export function mediaCorretagem(ano: number, vendas: readonly VendaVgv[], comissoes: readonly ComissaoConferidaVgc[], contratos: readonly Contrato[], foraDoAno: readonly string[] = [], doProcesso: readonly Contrato[] = []) {
  const porVenda = new Map(vendas.map(v => [v.id, v]));
  const excluidos = new Set(foraDoAno);
  const porContrato = new Map(contratos.map(c => [c.id, c]));
  if (porContrato.size !== contratos.length) throw new Error("Contrato duplicado na média de corretagem.");
  const pendentes: { id: string; imovel: string }[] = [];
  let soma = 0;
  let quantidade = 0;
  for (const c of comissoes) {
    if (c.ano !== ano) continue;
    if (c.processoId) {
      const v = porVenda.get(c.processoId);
      if (!v || excluidos.has(v.id) || v.categoria !== "venda" || v.status === "cancelado" || !v.data_criacao.startsWith(`${ano}-`)) continue;
    }
    const contrato = porContrato.get(c.id);
    if (!contrato) { pendentes.push({ id: c.id, imovel: c.imovel }); continue; }
    const { vendaCentavos, comissaoCentavos } = contrato;
    if (!Number.isSafeInteger(vendaCentavos) || vendaCentavos <= 0 || !Number.isSafeInteger(comissaoCentavos) || comissaoCentavos <= 0 || comissaoCentavos > vendaCentavos) throw new Error("Valores inválidos na média de corretagem.");
    soma += comissaoCentavos / vendaCentavos * 100;
    quantidade++;
  }
  for (const c of doProcesso) {
    soma += c.comissaoCentavos / c.vendaCentavos * 100;
    quantidade++;
  }
  return { percentual: quantidade ? soma / quantidade : null, quantidade, pendentes };
}
