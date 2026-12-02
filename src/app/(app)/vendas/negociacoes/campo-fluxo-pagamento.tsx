"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { CampoMoeda } from "@/components/campo-moeda";
import { INPUT_CLASS } from "@/components/ui/styles";
import {
  MAX_ITENS_FLUXO,
  TIPOS_PAGAMENTO,
  resumoFluxo,
  usaBanco,
  type ItemFluxo,
  type TipoPagamento,
} from "@/lib/negociacoes/fluxo";

type Linha = ItemFluxo & { chave: number };

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ATALHOS: { tipo: TipoPagamento; rotulo: string }[] = [
  { tipo: "sinal", rotulo: "Sinal" },
  { tipo: "entrada", rotulo: "Entrada" },
  { tipo: "financiamento", rotulo: "Financiamento" },
  { tipo: "fgts", rotulo: "FGTS" },
  { tipo: "parcelas", rotulo: "Parcelas" },
];

/**
 * Composição do pagamento da proposta (entrada, financiamento, FGTS…). Envia
 * tudo num campo oculto `fluxo_pagamento` (JSON), validado no servidor por
 * `validarFluxo`. Compara a soma com o "Valor da proposta" do mesmo formulário.
 */
export function CampoFluxoPagamento({ formId, inicial }: { formId: string; inicial: ItemFluxo[] }) {
  const proxima = useRef(inicial.length);
  const [linhas, setLinhas] = useState<Linha[]>(() => inicial.map((i, n) => ({ ...i, chave: n })));
  const [proposta, setProposta] = useState(0);

  // Acompanha o "Valor da proposta" digitado no mesmo formulário.
  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    const ler = () => {
      const campo = form?.querySelector<HTMLInputElement>("#valor");
      setProposta(parseInt((campo?.value ?? "").replace(/\D/g, "") || "0", 10));
    };
    ler();
    form?.addEventListener("input", ler);
    return () => form?.removeEventListener("input", ler);
  }, [formId]);

  const alterar = (chave: number, mudanca: Partial<ItemFluxo>) =>
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l)));
  const adicionar = (tipo: TipoPagamento) =>
    setLinhas((ls) =>
      ls.length >= MAX_ITENS_FLUXO
        ? ls
        : [...ls, { chave: proxima.current++, tipo, valor_centavos: 0, data: null, banco: "", observacao: "" }],
    );
  const remover = (chave: number) => setLinhas((ls) => ls.filter((l) => l.chave !== chave));

  const { total, diferenca } = resumoFluxo(linhas, proposta);
  const json = JSON.stringify(
    linhas.map((l) => ({ tipo: l.tipo, valor_centavos: l.valor_centavos, data: l.data, banco: l.banco, observacao: l.observacao })),
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name="fluxo_pagamento" value={json} />
      {linhas.length > 0 && (
        <ul className="space-y-2" aria-label="Itens do fluxo de pagamento">
          {linhas.map((l, n) => (
            <li key={l.chave} className="grid gap-2 rounded-xl border border-border/70 bg-background/40 p-3 sm:grid-cols-2 lg:grid-cols-[minmax(11rem,1.3fr)_minmax(9rem,1fr)_10rem_minmax(8rem,1fr)_auto] lg:items-end">
              <div className="min-w-0">
                <label htmlFor={`fluxo-tipo-${l.chave}`} className="mb-1 block text-xs font-medium text-ink-muted">Forma {n + 1}</label>
                <select id={`fluxo-tipo-${l.chave}`} value={l.tipo} onChange={(e) => alterar(l.chave, { tipo: e.target.value as TipoPagamento, banco: usaBanco(e.target.value) ? l.banco : "" })} className={INPUT_CLASS}>
                  {TIPOS_PAGAMENTO.map((t) => <option key={t.tipo} value={t.tipo}>{t.rotulo}</option>)}
                </select>
              </div>
              <div className="min-w-0">
                <label htmlFor={`fluxo-valor-${l.chave}`} className="mb-1 block text-xs font-medium text-ink-muted">Valor</label>
                <CampoMoeda id={`fluxo-valor-${l.chave}`} defaultValue={l.valor_centavos ? l.valor_centavos / 100 : null}
                  onValorChange={(reais) => alterar(l.chave, { valor_centavos: Math.round(reais * 100) })} className={`${INPUT_CLASS} w-full`} />
              </div>
              <div className="min-w-0">
                <label htmlFor={`fluxo-data-${l.chave}`} className="mb-1 block text-xs font-medium text-ink-muted">Data prevista</label>
                <input id={`fluxo-data-${l.chave}`} type="date" min="2000-01-01" max="2100-12-31" value={l.data ?? ""} onChange={(e) => alterar(l.chave, { data: e.target.value || null })} className={INPUT_CLASS} />
              </div>
              <div className="min-w-0">
                {usaBanco(l.tipo) ? (
                  <>
                    <label htmlFor={`fluxo-banco-${l.chave}`} className="mb-1 block text-xs font-medium text-ink-muted">{l.tipo === "consorcio" ? "Administradora" : "Banco"}</label>
                    <input id={`fluxo-banco-${l.chave}`} maxLength={60} value={l.banco} onChange={(e) => alterar(l.chave, { banco: e.target.value })} placeholder="Ex.: Caixa" className={INPUT_CLASS} />
                  </>
                ) : (
                  <>
                    <label htmlFor={`fluxo-obs-${l.chave}`} className="mb-1 block text-xs font-medium text-ink-muted">Detalhe</label>
                    <input id={`fluxo-obs-${l.chave}`} maxLength={200} value={l.observacao} onChange={(e) => alterar(l.chave, { observacao: e.target.value })} placeholder={l.tipo === "parcelas" ? "Ex.: 12x de R$ 10 mil" : "Opcional"} className={INPUT_CLASS} />
                  </>
                )}
              </div>
              <button type="button" onClick={() => remover(l.chave)} aria-label={`Remover forma ${n + 1}`} title="Remover"
                className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg px-3 text-sm text-ink-muted hover:bg-surface hover:text-rose-700 sm:col-span-2 lg:col-span-1">
                <Trash2 size={16} aria-hidden /> <span className="lg:sr-only">Remover</span>
              </button>
              {usaBanco(l.tipo) && (
                <div className="min-w-0 sm:col-span-2 lg:col-span-5">
                  <label htmlFor={`fluxo-obs-${l.chave}`} className="sr-only">Detalhe da forma {n + 1}</label>
                  <input id={`fluxo-obs-${l.chave}`} maxLength={200} value={l.observacao} onChange={(e) => alterar(l.chave, { observacao: e.target.value })} placeholder="Detalhe (opcional): prazo, carta de crédito aprovada…" className={INPUT_CLASS} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-ink-muted">Adicionar:</span>
        {ATALHOS.map((a) => (
          <button key={a.tipo} type="button" onClick={() => adicionar(a.tipo)} disabled={linhas.length >= MAX_ITENS_FLUXO}
            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border/80 bg-surface px-3 text-sm text-ink-muted transition hover:border-brand/40 hover:text-brand disabled:opacity-40">
            <Plus size={14} aria-hidden /> {a.rotulo}
          </button>
        ))}
        <button type="button" onClick={() => adicionar("outro")} disabled={linhas.length >= MAX_ITENS_FLUXO}
          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border/80 bg-surface px-3 text-sm text-ink-muted transition hover:border-brand/40 hover:text-brand disabled:opacity-40">
          <Plus size={14} aria-hidden /> Outra forma
        </button>
      </div>
      {linhas.length > 0 && (
        <p role="status" className={`text-sm ${diferenca === 0 ? "text-emerald-800" : "text-amber-900"}`}>
          Soma do fluxo: <strong className="tabular-nums">{brl(total)}</strong>
          {proposta > 0 && (
            diferenca === 0
              ? " · confere com o valor da proposta."
              : diferenca > 0
                ? <> · faltam <strong className="tabular-nums">{brl(diferenca)}</strong> para o valor da proposta ({brl(proposta)}).</>
                : <> · passa <strong className="tabular-nums">{brl(-diferenca)}</strong> do valor da proposta ({brl(proposta)}).</>
          )}
        </p>
      )}
    </div>
  );
}
