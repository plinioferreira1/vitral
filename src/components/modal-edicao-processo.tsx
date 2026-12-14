"use client";

import { useId, useRef } from "react";
import { Pencil, X } from "lucide-react";

export function ModalEdicaoProcesso({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();
  return <>
    <button type="button" onClick={() => ref.current?.showModal()} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-border-strong hover:bg-background">
      <Pencil className="h-3.5 w-3.5" />
      Editar processo
    </button>
    <dialog ref={ref} aria-labelledby={tituloId} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }} className="app-content v08-card v08-marca m-auto max-h-[calc(100dvh-1rem)] w-[min(96vw,820px)] overflow-hidden rounded-xl border border-border bg-surface p-0 shadow-2xl backdrop:bg-black/45 open:flex open:flex-col sm:max-h-[calc(100dvh-2rem)]">
      <div className="v08-form-heading flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-5"><div className="min-w-0"><h2 id={tituloId} className="flex items-center gap-2 text-lg font-bold"><Pencil size={18} aria-hidden /> Editar processo</h2><p className="text-xs text-ink-muted">Atualize os dados e salve as alterações.</p></div><button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg p-2 text-ink-muted hover:bg-background"><X className="h-5 w-5" /></button></div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background px-3 pb-3 pt-3 sm:p-4">{children}</div>
    </dialog>
  </>;
}
