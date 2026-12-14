import type { ReactNode } from "react";

type Tom = "marca" | "ouro" | "verde" | "azul" | "rosa";

export function PainelDetalheV08({ titulo, tom = "marca", id, icone, acao, children }: {
  titulo: ReactNode;
  tom?: Tom;
  id?: string;
  icone?: ReactNode;
  acao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`v08-card v08-${tom} min-w-0 scroll-mt-24 rounded-xl border border-border bg-surface shadow-sm`}>
      <header className="v08-form-heading flex flex-wrap items-center justify-between gap-2 rounded-t-lg px-4 py-3">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold">{icone}{titulo}</h2>
        {acao && <div className="flex flex-wrap items-center gap-2">{acao}</div>}
      </header>
      <div className="min-w-0 space-y-3 p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function IndicadoresDetalheV08({ itens }: {
  itens: { rotulo: string; valor: ReactNode; tom?: Tom }[];
}) {
  return (
    <dl className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {itens.map(({ rotulo, valor, tom = "marca" }) => (
        <div key={rotulo} className={`v08-card v08-${tom} min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm`}>
          <dt className="text-xs font-medium text-ink-muted">{rotulo}</dt>
          <dd className="mt-1 break-words text-lg font-semibold tabular-nums text-ink">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
