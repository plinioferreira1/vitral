import type { ReactNode } from "react";

type Tom = "marca" | "ouro" | "verde" | "azul" | "rosa";

/** Seção visual de formulário. Não altera campos, estado, ações ou submissão. */
export function SecaoFormularioV08({ titulo, descricao, tom = "marca", children }: {
  titulo: string;
  descricao?: string;
  tom?: Tom;
  children: ReactNode;
}) {
  return (
    <section className={`v08-card v08-${tom} min-w-0 rounded-xl border border-border bg-surface shadow-sm`}>
      <header className="v08-form-heading rounded-t-lg px-4 py-3">
        <h2 className="text-sm font-semibold">{titulo}</h2>
        {descricao && <p className="mt-1 text-xs leading-5 text-ink-muted">{descricao}</p>}
      </header>
      <div className="min-w-0 space-y-3 p-4 sm:p-5">{children}</div>
    </section>
  );
}
