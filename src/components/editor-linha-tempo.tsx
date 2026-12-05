"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, GripVertical, Loader2, Plus, Trash2 } from "lucide-react";
import { LIMITE_NOME_ETAPA, sugestoesDisponiveis } from "@/lib/vendas/linha-tempo";

interface EtapaResumo {
  id: string;
  nome: string;
  status: string;
}

type Item = { chave: string; id: string | null; nome: string; status: string };

/**
 * Editor da linha do tempo do processo: arrastar (ou setas) para reordenar,
 * renomear, incluir etapas (inclusive várias intermediárias numeradas) e
 * tirar etapas pendentes. Prazo e valor de cada etapa continuam no cartão
 * da etapa, depois de salvar.
 */
export function EditorLinhaTempo({ processoId, etapasIniciais }: { processoId: string; etapasIniciais: EtapaResumo[] }) {
  const router = useRouter();
  const [itens, setItens] = useState<Item[]>(() => etapasIniciais.map((e) => ({ chave: e.id, id: e.id, nome: e.nome, status: e.status })));
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [nova, setNova] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const sugestoes = sugestoesDisponiveis(itens.map((i) => i.nome));

  function mover(origem: number, destino: number) {
    if (destino < 0 || destino >= itens.length || origem === destino) return;
    setItens((lista) => {
      const l = [...lista];
      const [item] = l.splice(origem, 1);
      l.splice(destino, 0, item);
      return l;
    });
  }

  function incluir(nome: string) {
    const limpo = nome.trim();
    if (!limpo) return;
    setItens((l) => [...l, { chave: `novo-${Date.now()}-${l.length}`, id: null, nome: limpo, status: "pendente" }]);
    setNova("");
    setErro(null);
  }

  async function salvar(evento: React.MouseEvent<HTMLButtonElement>) {
    const detalhes = evento.currentTarget.closest("details");
    setErro(null);
    setSalvando(true);
    try {
      const r = await fetch(`/processos/${processoId}/linha-tempo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ etapas: itens.map((i) => ({ id: i.id, nome: i.nome })) }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; erro?: string };
      if (!j.ok) {
        setErro(j.erro ?? "Não foi possível salvar. Tente de novo.");
        return;
      }
      detalhes?.removeAttribute("open");
      router.refresh();
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="px-1 text-[11px] text-ink-muted">Arraste ou use as setas para reordenar. Clique no nome para renomear. Prazo e valor de cada etapa você ajusta no cartão dela.</p>
      <ol className="max-h-[50vh] space-y-1 overflow-y-auto">
        {itens.map((e, i) => (
          <li
            key={e.chave}
            draggable
            onDragStart={() => setArrastando(e.chave)}
            onDragOver={(ev) => ev.preventDefault()}
            onDrop={() => {
              const origem = itens.findIndex((x) => x.chave === arrastando);
              if (origem >= 0) mover(origem, i);
            }}
            onDragEnd={() => setArrastando(null)}
            className={`flex items-center gap-1 rounded-md border px-1 py-1 text-xs ${arrastando === e.chave ? "border-brand bg-background opacity-60" : "border-border/60 bg-surface"}`}
          >
            <GripVertical size={14} aria-hidden="true" className="shrink-0 cursor-grab text-ink-muted" />
            <span className="w-5 shrink-0 text-right tabular-nums text-ink-muted">{i + 1}.</span>
            <input
              value={e.nome}
              maxLength={LIMITE_NOME_ETAPA}
              onChange={(ev) => setItens((l) => l.map((x) => (x.chave === e.chave ? { ...x, nome: ev.target.value } : x)))}
              aria-label={`Nome da etapa ${i + 1}`}
              className="min-h-9 min-w-0 flex-1 rounded border border-transparent bg-transparent px-1.5 text-xs text-ink outline-none hover:border-border focus:border-brand"
            />
            {e.status === "concluida" && <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800">concluída</span>}
            {!e.id && <span className="shrink-0 rounded bg-brand/10 px-1.5 py-0.5 text-[10px] font-medium text-brand">nova</span>}
            <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, i - 1)} className="grid size-8 shrink-0 place-items-center rounded text-ink-muted hover:bg-background disabled:opacity-30"><ArrowUp size={13} /></button>
            <button type="button" aria-label="Descer" disabled={i === itens.length - 1} onClick={() => mover(i, i + 1)} className="grid size-8 shrink-0 place-items-center rounded text-ink-muted hover:bg-background disabled:opacity-30"><ArrowDown size={13} /></button>
            <button
              type="button"
              aria-label={`Tirar ${e.nome}`}
              title={e.status === "concluida" ? "Etapa concluída não pode sair" : "Tirar da linha do tempo"}
              disabled={e.status === "concluida"}
              onClick={() => setItens((l) => l.filter((x) => x.chave !== e.chave))}
              className="grid size-8 shrink-0 place-items-center rounded text-ink-muted hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30"
            >
              <Trash2 size={13} />
            </button>
          </li>
        ))}
      </ol>

      <div className="rounded-md border border-dashed border-border p-2">
        <p className="mb-1.5 text-[11px] font-medium text-ink-muted">Incluir etapa</p>
        <div className="flex flex-wrap gap-1">
          {sugestoes.map((s) => (
            <button key={s} type="button" onClick={() => incluir(s)} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border bg-surface px-2 text-[11px] text-ink hover:border-brand hover:text-brand">
              <Plus size={11} aria-hidden="true" /> {s}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-1">
          <input
            value={nova}
            maxLength={LIMITE_NOME_ETAPA}
            onChange={(ev) => setNova(ev.target.value)}
            onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); incluir(nova); } }}
            placeholder="Outra etapa…"
            aria-label="Nome da nova etapa"
            className="min-h-9 min-w-0 flex-1 rounded-md border border-border bg-surface px-2 text-xs text-ink outline-none focus:border-brand"
          />
          <button type="button" disabled={!nova.trim()} onClick={() => incluir(nova)} className="min-h-9 shrink-0 rounded-md border border-border px-2.5 text-xs font-medium text-ink hover:border-brand disabled:opacity-40">Incluir</button>
        </div>
        <p className="mt-1.5 text-[10px] text-ink-muted">Etapas com “Intermediária” no nome recebem lembrete 2 dias antes e na véspera.</p>
      </div>

      {erro && <p role="alert" className="rounded bg-rose-50 px-2 py-1.5 text-xs text-rose-800">{erro}</p>}
      <button
        type="button"
        onClick={salvar}
        disabled={salvando}
        className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md bg-brand px-3 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
      >
        {salvando && <Loader2 size={13} className="animate-spin" />} {salvando ? "Salvando…" : "Salvar linha do tempo"}
      </button>
    </div>
  );
}
