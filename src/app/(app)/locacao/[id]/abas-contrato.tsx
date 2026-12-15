"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { ABAS_CONTRATO, abaDaAncoraContrato, type AbaContrato } from "@/lib/locacao/contrato-abas";

const lerHash = () => window.location.hash;
const hashServidor = () => "";
function observarHash(atualizar: () => void) {
  window.addEventListener("hashchange", atualizar);
  window.addEventListener("popstate", atualizar);
  return () => {
    window.removeEventListener("hashchange", atualizar);
    window.removeEventListener("popstate", atualizar);
  };
}

/** Somente a área escolhida fica visível; os formulários continuam montados
 * para não descartar edições ao consultar outra aba. Os hashes antigos continuam válidos. */
export function AbasContrato({ paineis, veEmails }: { paineis: Record<AbaContrato, ReactNode>; veEmails: boolean }) {
  const hash = useSyncExternalStore(observarHash, lerHash, hashServidor);
  const ativa = abaDaAncoraContrato(hash);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const barra = nav.current;
    const link = barra?.querySelector<HTMLElement>('[aria-current="location"]');
    if (barra && link && barra.scrollWidth > barra.clientWidth) {
      barra.scrollLeft = link.offsetLeft - barra.offsetLeft - 8;
    }
    if (!hash) return;
    const alvo = document.getElementById(hash.slice(1));
    if (!alvo || !ABAS_CONTRATO.some(aba => aba.destinos.some(destino => "#" + destino === hash))) return;
    if (alvo instanceof HTMLDetailsElement) alvo.open = true;
    alvo.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <div className="min-w-0 space-y-4">
      <nav ref={nav} aria-label="Áreas do contrato" className="sticky top-0 z-10 flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain rounded-xl border border-border/70 bg-surface/95 p-1.5 shadow-sm backdrop-blur sm:flex-wrap">
        {ABAS_CONTRATO.map(aba => (
          <a key={aba.id} href={"#" + aba.ancora} aria-current={ativa === aba.id ? "location" : undefined}
            className={"inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand " + (ativa === aba.id ? "bg-brand-soft text-brand" : "text-ink-muted hover:bg-background hover:text-ink")}>
            {aba.id === "documentos" && veEmails ? "Documentos e e-mails" : aba.label}
          </a>
        ))}
      </nav>
      {ABAS_CONTRATO.map(aba => (
        <div key={aba.id} hidden={ativa !== aba.id} className="min-w-0 space-y-4">
          {paineis[aba.id]}
        </div>
      ))}
    </div>
  );
}
