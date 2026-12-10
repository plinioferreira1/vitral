"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

/**
 * "Ações em lote" dos lançamentos. Fica recolhido até alguém marcar uma linha
 * na tabela; aí abre sozinho, mostra quantos foram marcados e gruda no topo da
 * tela enquanto a pessoa rola a lista, para "Dar baixa nos selecionados"
 * nunca ficar escondido.
 */
export function PainelAcoesLote({ formId = "form-acoes-lote", children }: { formId?: string; children: ReactNode }) {
  const detalhes = useRef<HTMLDetailsElement>(null);
  const [quantidade, setQuantidade] = useState(0);

  useEffect(() => {
    const seletor = `input[type="checkbox"][name="ids"][form="${formId}"]`;
    let anterior = 0;
    const atualizar = () => {
      const marcados = document.querySelectorAll<HTMLInputElement>(`${seletor}:checked`).length;
      if (marcados > 0 && anterior === 0 && detalhes.current) detalhes.current.open = true;
      anterior = marcados;
      setQuantidade(marcados);
    };
    const aoAlterar = (e: Event) => {
      if (e.target instanceof HTMLInputElement && e.target.matches(seletor)) atualizar();
    };
    document.addEventListener("change", aoAlterar);
    atualizar();
    return () => document.removeEventListener("change", aoAlterar);
  }, [formId]);

  return (
    <details
      ref={detalhes}
      className={`group rounded-xl border bg-surface ${quantidade > 0 ? "sticky top-2 z-20 border-brand/40 shadow-md" : "border-border/70"}`}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-semibold text-ink">
        <SlidersHorizontal size={16} className="shrink-0 text-brand" aria-hidden="true" />
        Ações em lote
        <span className={`ml-auto text-xs ${quantidade > 0 ? "font-semibold text-brand" : "font-normal text-ink-muted"}`}>
          {quantidade > 0 ? `${quantidade} ${quantidade === 1 ? "selecionado" : "selecionados"}` : "Marque os lançamentos na tabela"}
        </span>
        <ChevronDown size={16} className="shrink-0 text-ink-muted transition group-open:rotate-180" aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}
