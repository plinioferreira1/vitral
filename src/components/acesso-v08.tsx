import Image from "next/image";
import { Building2, CalendarCheck2, FileSignature, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { SacraLogo } from "@/components/sacra-logo";

const recursos = [
  {
    titulo: "Processos imobiliários",
    texto: "Vendas, financiamentos e locações.",
    Icone: Building2,
    tom: "v08-azul",
    icone: "bg-sky-50 text-sky-700",
  },
  {
    titulo: "Agenda e prazos",
    texto: "Compromissos, demandas e vencimentos.",
    Icone: CalendarCheck2,
    tom: "v08-ouro",
    icone: "bg-gold-soft text-[#80591c]",
  },
  {
    titulo: "Documentos e financeiro",
    texto: "Contratos, assinaturas e contas.",
    Icone: FileSignature,
    tom: "v08-verde",
    icone: "bg-emerald-50 text-emerald-700",
  },
];

export const INPUT_ACESSO =
  "min-h-12 w-full min-w-0 rounded-lg border border-border-strong bg-surface px-3.5 py-3 text-base text-ink outline-none transition placeholder:text-ink-muted/80 focus:border-brand focus:ring-2 focus:ring-brand/15 sm:text-sm";

export const BOTAO_ACESSO =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#581010] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60";

export function AcessoV08({
  titulo,
  descricao,
  children,
  rodape,
}: {
  titulo: string;
  descricao: string;
  children: ReactNode;
  rodape?: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-background text-ink">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-4 py-4 sm:px-6 sm:py-6">
        <header className="flex min-w-0 items-center justify-between gap-4 border-b border-border pb-4 sm:pb-5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Image src="/brand/vitral-icone-bordo-dourado.svg" alt="" width={44} height={44} priority className="h-11 w-11 shrink-0" />
            <div className="min-w-0">
              <p className="text-[22px] font-bold leading-none tracking-[.1em] text-brand">VITRAL</p>
              <p className="mt-1 hidden text-xs font-medium text-ink-muted sm:block">Gestão de processos inteligentes</p>
            </div>
          </div>
          <SacraLogo className="w-28 sm:w-48" />
        </header>

        <div className="mx-auto grid w-full max-w-[1120px] flex-1 content-center gap-5 py-6 sm:py-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-6 xl:gap-8">
          <aside aria-label="Sobre o VITRAL" className="hidden min-w-0 flex-col gap-3 lg:flex">
            <section className="relative overflow-hidden rounded-xl border border-brand bg-brand px-6 py-7 text-white shadow-sm xl:px-8 xl:py-9">
              <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-1/3 opacity-[.12] [background:repeating-linear-gradient(135deg,transparent_0,transparent_32px,#fff_32px,#fff_33px)]" />
              <div className="relative space-y-3">
                <span aria-hidden="true" className="block h-1 w-10 rounded-full bg-[#e2b66c]" />
                <h2 className="max-w-[25rem] text-[30px] font-bold leading-tight tracking-[-.03em] text-white xl:text-[36px]">
                  Sua operação, em um só lugar.
                </h2>
                <p className="max-w-[27rem] text-sm leading-relaxed text-white/90">
                  Acompanhe os processos da Sacra Netimóveis com organização e clareza.
                </p>
              </div>
            </section>

            {recursos.map(({ titulo: nome, texto, Icone, tom, icone }) => (
              <section key={nome} className={`v08-card ${tom} flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-sm`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${icone}`}>
                  <Icone size={19} strokeWidth={2} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-ink">{nome}</h3>
                  <p className="mt-0.5 text-xs leading-5 text-ink-muted">{texto}</p>
                </div>
              </section>
            ))}
          </aside>

          <section aria-labelledby="titulo-acesso" className="v08-card v08-marca mx-auto flex w-full min-w-0 max-w-lg flex-col rounded-xl border border-border bg-surface shadow-[0_8px_32px_rgba(36,21,18,.07)] lg:mx-0 lg:max-w-none">
            <header className="v08-form-heading rounded-t-lg px-5 py-5 sm:px-7 sm:py-6">
              <h1 id="titulo-acesso" className="text-[25px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">{titulo}</h1>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{descricao}</p>
            </header>
            <div className="v08-form flex flex-1 flex-col justify-center px-5 py-5 sm:px-7 sm:py-7">
              {children}
            </div>
            {rodape && (
              <div className="border-t border-border px-5 py-4 text-center text-xs leading-5 text-ink-muted sm:px-7">
                {rodape}
              </div>
            )}
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-border pt-4 text-center text-xs leading-5 text-ink-muted ">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck size={16} aria-hidden="true" className="text-brand" /> Acesso restrito a usuários autorizados</span>
        </footer>
      </div>
    </main>
  );
}
