"use client";

import { useId, useMemo, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export type OpcaoIndicador = { id: string; nome: string };

function normalizar(valor: string) {
  return valor.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

/** Seletor pesquisável, sem perder o ID já gravado em rateios existentes. */
export function SeletorIndicador({ corretores, atual, aoAlterar }: { corretores: OpcaoIndicador[]; atual?: string | null; aoAlterar?: (id: string | null) => void }) {
  const id = useId();
  const [selecionado, setSelecionado] = useState(atual ?? "");
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const opcoes = useMemo(() => {
    const porNome = new Map<string, OpcaoIndicador>();
    // Preservar o ID escolhido caso haja mais de um cadastro com o mesmo nome.
    for (const corretor of corretores) {
      const chave = normalizar(corretor.nome);
      if (!chave) continue;
      if (!porNome.has(chave) || corretor.id === selecionado) porNome.set(chave, corretor);
    }
    const anterior = corretores.find(c => c.id === selecionado);
    if (anterior && ![...porNome.values()].some(c => c.id === anterior.id))
      porNome.set(normalizar(anterior.nome) + ":" + anterior.id, anterior);
    return [...porNome.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }, [corretores, selecionado]);
  const escolhido = corretores.find(c => c.id === selecionado);
  const encontrados = opcoes.filter(c => normalizar(c.nome).includes(normalizar(busca)));
  function escolher(valor: string) {
    setSelecionado(valor);
    aoAlterar?.(valor || null);
    setBusca("");
    setAberto(false);
  }
  return (
    <div className="relative min-w-0">
      <label id={id + "-rotulo"} className="block text-xs font-semibold text-ink-muted">
        Corretor indicador
      </label>
      <input type="hidden" name="indicador_id" value={selecionado} />
      <button
        type="button"
        aria-labelledby={id + "-rotulo"}
        aria-expanded={aberto}
        aria-controls={id + "-lista"}
        onClick={() => setAberto(v => !v)}
        className="mt-1 flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-left text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span className="min-w-0 flex-1 truncate">{escolhido?.nome ?? (selecionado ? "Cadastro anterior indisponível" : "Sem indicação")}</span>
        <ChevronDown size={17} aria-hidden="true" className="shrink-0 text-ink-muted" />
      </button>
      {aberto && (
        <div
          id={id + "-lista"}
          className="absolute left-0 right-0 top-full z-30 mt-1 rounded-lg border border-border bg-surface p-2 shadow-xl"
          onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAberto(false); }}
          onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); setAberto(false); } }}
        >
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              autoFocus
              type="search"
              aria-label="Buscar corretor indicador"
              placeholder="Digite o nome do corretor"
              value={busca}
              onChange={e => setBusca(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-brand"
            />
          </div>
          <div className="mt-2 max-h-56 overflow-y-auto" role="group" aria-label="Corretores encontrados">
            {(!busca || "sem indicação".includes(normalizar(busca))) && (
              <button type="button" onClick={() => escolher("")} className="flex min-h-10 w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-background">
                Sem indicação {!selecionado && <Check size={15} className="text-brand" />}
              </button>
            )}
            {encontrados.map(c => (
              <button key={c.id} type="button" onClick={() => escolher(c.id)}
                className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-background">
                <span className="truncate">{c.nome}</span>{selecionado === c.id && <Check size={15} className="shrink-0 text-brand" />}
              </button>
            ))}
            {!encontrados.length && busca && <p className="px-3 py-3 text-xs text-ink-muted">Nenhum corretor encontrado.</p>}
          </div>
          <button type="button" onClick={() => { setBusca(""); setAberto(false); }}
            className="mt-2 flex min-h-9 w-full items-center justify-center gap-1 border-t border-border pt-2 text-xs font-semibold text-ink-muted hover:text-ink">
            <X size={13} /> Fechar
          </button>
        </div>
      )}
    </div>
  );
}
