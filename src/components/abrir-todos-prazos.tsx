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
      className="inline-flex min-h-11 max-w-full min-w-0 items-center rounded-md px-2 py-2 text-left text-xs font-semibold leading-5 text-brand underline underline-offset-2 break-words hover:text-rose-800">
      {texto}
    </button>
  );
}
