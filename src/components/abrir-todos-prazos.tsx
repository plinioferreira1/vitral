"use client";

import { useCallback } from "react";

/** Abre a lista nativa de consulta antes de levar o foco ao destino. */
export function AbrirTodosPrazos({ texto }: { texto: string }) {
  const abrir = useCallback(() => {
    const painel = document.getElementById("todos-prazos-finais");
    if (painel instanceof HTMLDetailsElement) {
      painel.open = true;
      painel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);
  return (
    <button type="button" onClick={abrir}
      className="min-h-11 rounded-md px-2 text-left text-xs font-semibold text-brand underline underline-offset-2 hover:text-rose-800">
      {texto}
    </button>
  );
}
