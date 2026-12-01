"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { CampoMoeda } from "@/components/campo-moeda";
import { INPUT_CLASS } from "@/components/ui/styles";

type Condicao = { descricao: string; valor: number | null };
type Linha = Condicao & { id: number };

const campoClasse = `${INPUT_CLASS} min-h-11 text-base sm:text-sm`;

export function CondicoesPagamento({ iniciais = [] }: { iniciais?: Condicao[] }) {
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    Array.from({ length: Math.max(6, iniciais.length) }, (_, id) => ({
      id,
      descricao: iniciais[id]?.descricao ?? "",
      valor: iniciais[id]?.valor ?? null,
    }))
  );

  function adicionar() {
    setLinhas((atual) => [
      ...atual,
      { id: Math.max(-1, ...atual.map((c) => c.id)) + 1, descricao: "", valor: null },
    ]);
  }

  function remover(id: number) {
    setLinhas((atual) => atual.filter((c) => c.id !== id));
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {linhas.map((condicao, indice) => (
          <div key={condicao.id} className="relative rounded-xl border border-border bg-background/40 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-ink">Condição {indice + 1}</span>
              <button
                type="button"
                onClick={() => remover(condicao.id)}
                className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs text-ink-muted hover:bg-background hover:text-red-600"
                aria-label={`Remover condição ${indice + 1}`}
              >
                <Trash2 size={15} /> Remover
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
              <label className="block min-w-0 text-sm font-medium text-ink">
                Descrição
                <input
                  name={`condicao_descricao_${condicao.id}`}
                  defaultValue={condicao.descricao}
                  placeholder="Ex: Recursos próprios 30 dias após o sinal"
                  className={campoClasse}
                />
              </label>
              <label className="block min-w-0 text-sm font-medium text-ink">
                Valor
                <CampoMoeda
                  name={`condicao_valor_${condicao.id}`}
                  defaultValue={condicao.valor}
                  className={campoClasse}
                  placeholder="0,00"
                />
              </label>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={adicionar}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 text-sm font-medium text-brand hover:bg-background sm:w-auto"
      >
        <Plus size={16} /> Adicionar condição de pagamento
      </button>
    </div>
  );
}
