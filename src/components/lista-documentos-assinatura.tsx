"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { FileSignature, PencilLine, Search, Trash2, X } from "lucide-react";
import { BotaoEnviar } from "@/components/botao-enviar";
import { CARD_CLASS, INPUT_CLASS } from "@/components/ui/styles";
import { contarPorStatus, filtrarDocumentos, type FiltroStatusDocumento } from "@/lib/documentos-lista";

export type DocumentoAssinaturaLista = {
  id: string; titulo: string; pessoa: string; status: string;
  detalhe: string; detalheRotulo: string; href: string; editarHref?: string;
  /** Valor já formatado (ex.: propostas de compra). */
  valor?: string;
};

const STATUS: Record<string, { rotulo: string; classe: string }> = {
  pendente: { rotulo: "Aguardando assinatura", classe: "border-amber-200 bg-amber-50 text-amber-800" },
  assinado: { rotulo: "Assinado", classe: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  cancelado: { rotulo: "Cancelado", classe: "border-border bg-background text-ink-muted" },
};

const FILTROS: { chave: FiltroStatusDocumento; rotulo: string }[] = [
  { chave: "todos", rotulo: "Todos" },
  { chave: "pendente", rotulo: "Aguardando" },
  { chave: "assinado", rotulo: "Assinados" },
  { chave: "cancelado", rotulo: "Cancelados" },
];

/**
 * Lista padrão dos documentos com assinatura (autorizações, propostas, termos
 * de visita): pesquisa, filtro por situação, seleção para excluir e atalhos
 * de edição. A exclusão só envia os itens selecionados que estão visíveis.
 */
export function ListaDocumentosAssinatura({ documentos, acao, pessoaRotulo, novoHref, vazio, rotuloLista = "Documentos" }: {
  documentos: DocumentoAssinaturaLista[]; acao: (dados: FormData) => Promise<void>;
  pessoaRotulo: string; novoHref: string; vazio: string; rotuloLista?: string;
}) {
  return <SelecaoDocumentos key={documentos.map((d) => d.id).join(",")} documentos={documentos} acao={acao} pessoaRotulo={pessoaRotulo} novoHref={novoHref} vazio={vazio} rotuloLista={rotuloLista} />;
}

function SelecaoDocumentos({ documentos, acao, pessoaRotulo, novoHref, vazio, rotuloLista }: Parameters<typeof ListaDocumentosAssinatura>[0]) {
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [termo, setTermo] = useState("");
  const [status, setStatus] = useState<FiltroStatusDocumento>("todos");
  const visiveis = useMemo(() => filtrarDocumentos(documentos, termo, status), [documentos, termo, status]);
  const contagem = useMemo(() => contarPorStatus(documentos), [documentos]);
  const marcados = visiveis.filter((d) => selecionados.includes(d.id)).length;
  return <form action={acao} onSubmit={(evento) => {
    if (!marcados || !window.confirm(`Excluir ${marcados} documento(s) selecionado(s)? Esta ação não pode ser desfeita.`)) evento.preventDefault();
  }} className="space-y-3">
    {documentos.length > 0 && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 shadow-sm">
      <div className="relative w-full min-w-0 sm:w-72">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder={`Pesquisar imóvel ou ${pessoaRotulo.toLocaleLowerCase("pt-BR")}…`} aria-label={`Pesquisar em ${rotuloLista}`} className={`${INPUT_CLASS} pl-9 pr-10`} />
        {termo && <button type="button" onClick={() => setTermo("")} aria-label="Limpar pesquisa" className="absolute right-0 top-1/2 flex h-11 w-10 -translate-y-1/2 items-center justify-center text-ink-muted hover:text-ink"><X size={15} /></button>}
      </div>
      <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap gap-1.5">
        {FILTROS.map((f) => <button key={f.chave} type="button" aria-pressed={status === f.chave} onClick={() => setStatus(f.chave)}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold transition sm:min-h-9 ${status === f.chave ? "border-brand bg-brand-soft text-brand" : "border-border/80 bg-surface text-ink-muted hover:bg-background hover:text-ink"}`}>
          {f.rotulo} <span className="tabular-nums">({contagem[f.chave]})</span>
        </button>)}
      </div>
    </div>}
    <div className={`${CARD_CLASS} v08-card v08-marca overflow-hidden`}>
      <Conteudo documentos={documentos} visiveis={visiveis} pessoaRotulo={pessoaRotulo} novoHref={novoHref} vazio={vazio} selecionados={selecionados} setSelecionados={setSelecionados} marcados={marcados}
        limpar={() => { setTermo(""); setStatus("todos"); }} />
    </div>
  </form>;
}

function Conteudo({ documentos, visiveis, pessoaRotulo, novoHref, vazio, selecionados, setSelecionados, marcados, limpar }: {
  documentos: DocumentoAssinaturaLista[]; visiveis: DocumentoAssinaturaLista[]; pessoaRotulo: string; novoHref: string; vazio: string;
  selecionados: string[]; setSelecionados: React.Dispatch<React.SetStateAction<string[]>>; marcados: number; limpar: () => void;
}) {
  const { pending } = useFormStatus();
  if (!documentos.length) return <div className="flex flex-col items-center px-6 py-14 text-center"><FileSignature size={32} className="text-brand" aria-hidden /><h2 className="mt-4 font-semibold text-ink">{vazio}</h2><Link href={novoHref} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">Criar o primeiro documento</Link></div>;
  if (!visiveis.length) return <div className="px-6 py-10 text-center text-sm text-ink-muted"><p>Nenhum documento encontrado com esses filtros.</p><button type="button" onClick={limpar} className="mt-2 inline-flex min-h-11 items-center font-semibold text-brand hover:underline">Limpar pesquisa e filtros</button></div>;
  const todosVisiveis = visiveis.every((d) => selecionados.includes(d.id));
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-brand-soft/35 px-4 py-2 sm:px-5">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-brand" checked={todosVisiveis} disabled={pending}
        onChange={(e) => setSelecionados(e.target.checked ? [...new Set([...selecionados, ...visiveis.map((d) => d.id)])] : selecionados.filter((id) => !visiveis.some((d) => d.id === id)))} />
        {visiveis.length === documentos.length ? "Selecionar todos" : `Selecionar os ${visiveis.length} exibidos`}</label>
      <div className="flex flex-wrap items-center gap-3"><span aria-live="polite" className="text-xs text-ink-muted">{marcados} selecionado(s)</span><BotaoEnviar disabled={!marcados} textoEnviando="Excluindo…" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 text-sm font-semibold text-rose-700 disabled:opacity-40"><Trash2 size={16} aria-hidden /> Excluir selecionados</BotaoEnviar></div>
    </div>
    <ul className="divide-y divide-border">{visiveis.map((d) => {
      const status = STATUS[d.status] ?? { rotulo: d.status, classe: "border-border text-ink-muted" };
      const marcado = selecionados.includes(d.id);
      const selo = <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${status.classe}`}>{status.rotulo}</span>;
      const editar = d.editarHref && <Link href={d.editarHref} className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-brand hover:underline"><PencilLine size={13} aria-hidden /> Editar<span className="sr-only"> {d.titulo}</span></Link>;
      return <li key={d.id} className={`flex items-start gap-2 px-3 py-2.5 sm:items-center sm:gap-3 sm:px-4 ${marcado ? "bg-brand-soft/40" : "hover:bg-background/60"}`}>
        <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center"><input aria-label={`Selecionar documento de ${d.titulo}`} type="checkbox" name="ids" value={d.id} className="h-4 w-4 accent-brand" checked={marcado} disabled={pending} onChange={(e) => setSelecionados((antes) => e.target.checked ? [...antes, d.id] : antes.filter((id) => id !== d.id))} /></label>
        <div className="min-w-0 flex-1"><Link href={d.href} className="inline-flex min-h-11 items-center break-words text-sm font-semibold text-ink hover:text-brand">{d.titulo}</Link>
          <div className={`grid gap-x-8 gap-y-2 ${d.valor ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            <p className="text-sm text-ink-muted"><span className="block text-[11px] font-medium uppercase tracking-wide">{pessoaRotulo}</span><span className="break-words text-ink">{d.pessoa}</span></p>
            {d.valor && <p className="text-sm text-ink-muted"><span className="block text-[11px] font-medium uppercase tracking-wide">Valor</span><span className="tabular-nums text-ink">{d.valor}</span></p>}
            <p className="text-sm text-ink-muted"><span className="block text-[11px] font-medium uppercase tracking-wide">{d.detalheRotulo}</span><span className="break-words text-ink">{d.detalhe}</span></p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 sm:hidden">{selo}{editar}</div>
        </div>
        <div className="hidden w-32 shrink-0 flex-col items-end gap-2 sm:flex lg:w-40">{selo}{editar}</div>
      </li>;
    })}</ul>
  </>;
}
