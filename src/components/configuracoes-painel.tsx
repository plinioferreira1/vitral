"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookMarked, Briefcase, ChevronRight, ClipboardList, Clock, GraduationCap, KeyRound,
  ListChecks, Mail, Repeat, Search, Sprout, Tags, Users, X, type LucideIcon,
} from "lucide-react";
import { filtrarConfiguracoes, type IconeConfiguracao } from "@/lib/configuracoes-menu";
import { CARD_CLASS, INPUT_CLASS } from "@/components/ui/styles";

const ICONES: Record<IconeConfiguracao, LucideIcon> = {
  usuarios: Users,
  pessoal: Briefcase,
  "regras-pessoal": Clock,
  etapas: ListChecks,
  checklist: ClipboardList,
  rotinas: Repeat,
  categorias: Tags,
  email: Mail,
  termo: KeyRound,
  tutoriais: BookMarked,
  "primeiros-passos": GraduationCap,
  desenvolvimento: Sprout,
};

/**
 * Página única das Configurações: poucos grupos, uma linha por configuração
 * e busca instantânea. Enter abre o primeiro resultado; Esc limpa a busca.
 */
export function ConfiguracoesPainel({ ehDiretor = false }: { ehDiretor?: boolean }) {
  const id = useId();
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const grupos = useMemo(() => filtrarConfiguracoes(busca, { ehDiretor }), [busca, ehDiretor]);
  const total = grupos.reduce((n, g) => n + g.links.length, 0);
  const primeiro = grupos[0]?.links[0];

  return (
    <div className="space-y-5">
      <div className="relative max-w-xl">
        <label htmlFor={id} className="sr-only">Buscar uma configuração</label>
        <Search size={17} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          id={id}
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && busca.trim() && primeiro) {
              e.preventDefault();
              router.push(primeiro.href);
            }
            if (e.key === "Escape") setBusca("");
          }}
          placeholder="Buscar: usuários, e-mail, categorias, jornada…"
          aria-describedby={`${id}-dica`}
          className={`${INPUT_CLASS} pl-10 pr-10`}
        />
        {busca && (
          <button type="button" onClick={() => setBusca("")} aria-label="Limpar busca"
            className="absolute right-0 top-1/2 flex h-11 w-10 -translate-y-1/2 items-center justify-center text-ink-muted hover:text-ink">
            <X size={16} aria-hidden />
          </button>
        )}
      </div>
      <p id={`${id}-dica`} role="status" className="text-xs text-ink-muted">
        {busca.trim()
          ? total
            ? `${total} resultado(s). Enter abre “${primeiro?.label}”.`
            : "Nenhuma configuração encontrada."
          : `${total} configurações em ${grupos.length} grupos.`}
      </p>

      {grupos.length ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {grupos.map((grupo) => (
            <section key={grupo.titulo} aria-labelledby={`${id}-${grupo.titulo}`} className="v08-config-group v08-card rounded-xl border border-border bg-surface shadow-sm">
              <div className="v08-config-heading rounded-t-lg border-b border-border px-4 py-3">
                <h2 id={`${id}-${grupo.titulo}`} className="text-sm font-semibold text-ink">{grupo.titulo}</h2>
                <p className="text-xs text-ink-muted">{grupo.descricao}</p>
              </div>
              <ul className="divide-y divide-border/70 overflow-hidden rounded-b-xl">
                {grupo.links.map((link) => {
                  const Icone = ICONES[link.icone];
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="group flex min-h-16 items-center gap-3 px-4 py-3 transition hover:bg-background focus-visible:bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg v08-config-icon">
                          <Icone size={18} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-ink group-hover:text-brand">{link.label}</span>
                          <span className="block text-xs leading-5 text-ink-muted">{link.descricao}</span>
                        </span>
                        <ChevronRight size={17} aria-hidden className="shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className={`${CARD_CLASS} p-8`}>
          <p className="text-sm text-ink-muted">Nenhuma configuração encontrada para “{busca}”.</p>
          <button type="button" onClick={() => setBusca("")} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">
            Limpar busca
          </button>
        </div>
      )}
    </div>
  );
}
