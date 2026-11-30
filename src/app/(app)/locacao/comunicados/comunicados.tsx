"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Mail, Paperclip, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MODELO_IPTU_TLP_2027 } from "@/lib/locacao/modelos-comunicado";
import { INPUT_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import {
  ACEITA_ANEXOS,
  aplicarCampos,
  BUCKET_COMUNICADOS,
  CAMPOS,
  erroAnexos,
  erroComunicado,
  filtrarDestinatarios,
  PUBLICOS,
  ROTULO_PAPEL,
  type Destinatario,
  type PublicoComunicado,
  type SemEmail,
} from "@/lib/locacao/comunicados";

export type ItemHistorico = {
  id: string;
  assunto: string;
  publico: string;
  criado_em: string;
  concluido: boolean;
  anexos: number;
  autor: string;
  envios: { nome: string; email: string; situacao: string; erro: string | null }[];
};

type Anexo = { caminho: string; nome: string; tamanho: number };
type Progresso = { id: string; total: number; enviados: number; erros: number; pendentes: number; terminou: boolean };

const API = "/locacao/comunicados/api";

async function chamar(corpo: Record<string, unknown>) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({ ok: false, erro: "Resposta inválida do servidor." }));
  return j as { ok: boolean; erro?: string } & Record<string, unknown>;
}

const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const ROTULO_PUBLICO: Record<string, string> = Object.fromEntries(PUBLICOS.map((p) => [p.valor, p.rotulo]));

export function Comunicados({ destinatarios, semEmail, condominios, historico, emailTeste }: {
  destinatarios: Destinatario[];
  semEmail: SemEmail[];
  condominios: string[];
  historico: ItemHistorico[];
  emailTeste: string;
}) {
  const router = useRouter();
  const [publico, setPublico] = useState<PublicoComunicado>("todos");
  const [condominio, setCondominio] = useState("");
  const [busca, setBusca] = useState("");
  const [desmarcados, setDesmarcados] = useState<Set<string>>(new Set());
  const [assunto, setAssunto] = useState("");
  const [mensagem, setMensagem] = useState("Olá, {primeiro_nome}!\n\n");
  const [anexos, setAnexos] = useState<Anexo[]>([]);
  const [lote, setLote] = useState(() => crypto.randomUUID());
  const [subindo, setSubindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [testando, setTestando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [progresso, setProgresso] = useState<Progresso | null>(null);
  const texto = useRef<HTMLTextAreaElement>(null);

  // quem entra no envio: público + condomínio, menos quem foi desmarcado (a busca só ajuda a achar)
  const alvo = useMemo(() => filtrarDestinatarios(destinatarios, { publico, condominio }), [destinatarios, publico, condominio]);
  const marcados = useMemo(() => alvo.filter((d) => !desmarcados.has(d.email)), [alvo, desmarcados]);
  const visiveis = useMemo(() => filtrarDestinatarios(alvo, { publico: "todos", busca }), [alvo, busca]);
  const semEmailFiltrados = semEmail.filter((s) =>
    (publico === "todos" || (publico === "inquilinos" ? s.papel === "inquilino" : s.papel === "proprietario")) && (!condominio || s.contrato.condominio === condominio)
  );
  const exemplo = marcados[0] ?? null;
  const enviando = !!progresso && !progresso.terminou;

  const alternar = (email: string) =>
    setDesmarcados((atual) => {
      const novo = new Set(atual);
      if (novo.has(email)) novo.delete(email);
      else novo.add(email);
      return novo;
    });
  const marcarVisiveis = (marcar: boolean) =>
    setDesmarcados((atual) => {
      const novo = new Set(atual);
      for (const d of visiveis) {
        if (marcar) novo.delete(d.email);
        else novo.add(d.email);
      }
      return novo;
    });

  function carregarModeloIptu() {
    if ((assunto.trim() || mensagem.trim() !== "Olá, {primeiro_nome}!") &&
        !window.confirm("Substituir o assunto e o texto atuais pelo modelo IPTU/TLP 2027?")) return;
    setPublico(MODELO_IPTU_TLP_2027.publico);
    setCondominio("");
    setBusca("");
    setDesmarcados(new Set());
    setAssunto(MODELO_IPTU_TLP_2027.assunto);
    setMensagem(MODELO_IPTU_TLP_2027.mensagem);
    setErro(null);
    setInfo("Modelo IPTU/TLP 2027 carregado. Revise os destinatários e o texto antes de enviar.");
  }

  function inserirCampo(campo: string) {
    const el = texto.current;
    if (!el) return setMensagem((m) => m + campo);
    const ini = el.selectionStart ?? mensagem.length;
    const fim = el.selectionEnd ?? ini;
    setMensagem(mensagem.slice(0, ini) + campo + mensagem.slice(fim));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(ini + campo.length, ini + campo.length);
    });
  }

  async function anexar(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setErro(null);
    const lista = [...arquivos];
    const invalido = erroAnexos([...anexos.map((a) => ({ name: a.nome, size: a.tamanho })), ...lista.map((f) => ({ name: f.name, size: f.size }))]);
    if (invalido) return setErro(invalido);
    setSubindo(true);
    const novos: Anexo[] = [];
    for (const f of lista) {
      const prep = await chamar({ acao: "preparar_anexo", lote, nome: f.name, tamanho: f.size });
      if (!prep.ok) { setErro(prep.erro ?? "Não foi possível anexar."); break; }
      const { error } = await createClient().storage.from(BUCKET_COMUNICADOS).uploadToSignedUrl(String(prep.caminho), String(prep.token), f, { contentType: f.type || undefined });
      if (error) { setErro(`Não foi possível enviar "${f.name}". Tente de novo.`); break; }
      novos.push({ caminho: String(prep.caminho), nome: f.name, tamanho: f.size });
    }
    setAnexos((a) => [...a, ...novos]);
    setSubindo(false);
  }

  const pedido = () => ({ lote, assunto, mensagem, publico, emails: marcados.map((d) => d.email), anexos: anexos.map((a) => ({ caminho: a.caminho, nome: a.nome })) });

  function conferir(): boolean {
    const invalido = erroComunicado({ assunto, mensagem, quantidade: marcados.length });
    setErro(invalido);
    return !invalido;
  }

  async function enviarTeste() {
    setInfo(null);
    if (!conferir()) return;
    setTestando(true);
    const r = await chamar({ acao: "teste", ...pedido() });
    setTestando(false);
    if (!r.ok) return setErro(r.erro ?? "Não foi possível enviar o teste.");
    setInfo(`Teste enviado para ${String(r.para)}, com os dados de ${String(r.exemplo)}. Confira na sua caixa de entrada.`);
  }

  async function processar(id: string, acaoInicial: "enviar" | "reenviar_falhas" = "enviar") {
    let acao: string = acaoInicial;
    for (let i = 0; i < 200; i++) {
      const r = await chamar({ acao, id });
      acao = "enviar";
      if (!r.ok) {
        setErro(r.erro ?? "O envio parou. Use “Continuar envio” no histórico.");
        setProgresso((p) => (p ? { ...p, terminou: true } : p));
        break;
      }
      const p: Progresso = { id, total: Number(r.total), enviados: Number(r.enviados), erros: Number(r.erros), pendentes: Number(r.pendentes), terminou: Number(r.pendentes) === 0 };
      setProgresso(p);
      if (p.terminou) break;
    }
    router.refresh();
  }

  async function confirmarEnvio() {
    setInfo(null);
    if (!conferir()) return;
    setConfirmando(false);
    const r = await chamar({ acao: "criar", ...pedido() });
    if (!r.ok) return setErro(r.erro ?? "Não foi possível começar o envio.");
    const id = String(r.id);
    setProgresso({ id, total: Number(r.total), enviados: 0, erros: 0, pendentes: Number(r.total), terminou: false });
    await processar(id);
    setAssunto("");
    setMensagem("Olá, {primeiro_nome}!\n\n");
    setAnexos([]);
    setLote(crypto.randomUUID());
  }

  return (
    <div className="grid w-full min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* destinatários */}
      <section className="min-w-0 rounded-2xl border border-border/70 bg-surface p-4 shadow-sm sm:p-5" aria-labelledby="quem">
        <h2 id="quem" className="text-sm font-semibold text-ink">1. Quem recebe</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Público">
          {PUBLICOS.map((p) => (
            <button
              key={p.valor}
              type="button"
              role="radio"
              aria-checked={publico === p.valor}
              onClick={() => setPublico(p.valor)}
              className={`min-h-11 rounded-lg border px-3 text-sm font-medium ${publico === p.valor ? "border-brand bg-brand text-white" : "border-border bg-background text-ink hover:border-brand"}`}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium text-ink-muted">
            Condomínio
            <select value={condominio} onChange={(e) => setCondominio(e.target.value)} className={`${INPUT_CLASS} mt-1 min-h-11`}>
              <option value="">Todos</option>
              {condominios.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-ink-muted">
            Procurar na lista
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, e-mail, endereço…" className={`${INPUT_CLASS} mt-1 min-h-11`} />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink"><strong className="tabular-nums">{marcados.length}</strong> de {alvo.length} marcada(s)</p>
          <div className="flex gap-3 text-xs font-semibold text-brand">
            <button type="button" className="min-h-11 hover:underline" onClick={() => marcarVisiveis(true)}>Marcar {busca ? "os encontrados" : "todos"}</button>
            <button type="button" className="min-h-11 hover:underline" onClick={() => marcarVisiveis(false)}>Desmarcar {busca ? "os encontrados" : "todos"}</button>
          </div>
        </div>
        <ul className="mt-2 max-h-[28rem] divide-y divide-border/60 overflow-y-auto rounded-xl border border-border/60">
          {visiveis.map((d) => (
            <li key={d.email}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-background">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-brand" checked={!desmarcados.has(d.email)} onChange={() => alternar(d.email)} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-medium text-ink">{d.nome} <span className="font-normal text-ink-muted">· {d.papeis.map((p) => ROTULO_PAPEL[p]).join(" e ")}</span></span>
                  <span className="block break-all text-xs text-ink-muted">{d.email}</span>
                  <span className="block break-words text-xs text-ink-muted">{d.contratos.map((c) => c.endereco || `Contrato ${c.numero ?? ""}`).join(" · ")}</span>
                </span>
              </label>
            </li>
          ))}
          {visiveis.length === 0 && <li className="px-3 py-4 text-sm text-ink-muted">Ninguém encontrado com esse filtro.</li>}
        </ul>
        {semEmailFiltrados.length > 0 && (
          <details className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <summary className="cursor-pointer font-semibold">{semEmailFiltrados.length} pessoa(s) sem e-mail no cadastro — não vão receber</summary>
            <ul className="mt-2 space-y-1">
              {semEmailFiltrados.map((s) => (
                <li key={`${s.cliente_id}-${s.papel}-${s.contrato.id}`}>
                  <a href={`/locacao/${s.contrato.id}`} className="font-medium underline">{s.nome}</a> · {ROTULO_PAPEL[s.papel]} · {s.contrato.endereco || `Contrato ${s.contrato.numero ?? ""}`}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {/* mensagem */}
      <section className="min-w-0 space-y-4 rounded-2xl border border-border/70 bg-surface p-4 shadow-sm sm:p-5" aria-labelledby="mensagem">
        <h2 id="mensagem" className="text-sm font-semibold text-ink">2. Mensagem</h2>
        <div className="rounded-xl border border-border/70 bg-background p-3">
          <p className="text-xs font-semibold text-ink">Modelos prontos</p>
          <p className="mt-1 text-xs text-ink-muted">Recupere um comunicado salvo no sistema, sem enviar automaticamente.</p>
          <button type="button" onClick={carregarModeloIptu} disabled={enviando || confirmando}
            className={`${SECONDARY_BUTTON_CLASS} mt-3 min-h-11 disabled:opacity-50`}>
            <Mail size={15} /> {MODELO_IPTU_TLP_2027.nome}
          </button>
        </div>
        <label className="block text-xs font-medium text-ink-muted">
          Assunto
          <input value={assunto} maxLength={150} onChange={(e) => setAssunto(e.target.value)} placeholder="Ex.: Reajuste anual do aluguel" className={`${INPUT_CLASS} mt-1 min-h-11`} />
        </label>
        <div>
          <label htmlFor="texto-comunicado" className="text-xs font-medium text-ink-muted">Texto</label>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {CAMPOS.map((c) => (
              <button key={c.campo} type="button" title={`Inserir ${c.descricao}`} onClick={() => inserirCampo(c.campo)} className="min-h-9 rounded-md border border-border bg-background px-2 text-xs text-ink hover:border-brand">
                + {c.descricao}
              </button>
            ))}
          </div>
          <textarea
            id="texto-comunicado"
            ref={texto}
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            rows={10}
            className={`${INPUT_CLASS} mt-2 min-h-56 font-normal leading-relaxed`}
          />
          <p className="mt-1 text-[11px] text-ink-muted">Linha em branco separa parágrafos. Os campos entre chaves são trocados pelos dados de cada pessoa.</p>
        </div>

        <div>
          <p className="text-xs font-medium text-ink-muted">Anexos <span className="font-normal">(opcional · PDF, imagem, Word ou Excel · até 5 arquivos e 10 MB no total)</span></p>
          <ul className="mt-1 space-y-1">
            {anexos.map((a) => (
              <li key={a.caminho} className="flex items-center gap-2 text-sm text-ink">
                <Paperclip size={14} aria-hidden="true" className="shrink-0 text-ink-muted" />
                <span className="min-w-0 flex-1 truncate">{a.nome}</span>
                <button type="button" aria-label={`Tirar ${a.nome}`} onClick={() => setAnexos((l) => l.filter((x) => x.caminho !== a.caminho))} className="grid size-9 place-items-center rounded-md text-ink-muted hover:text-rose-700"><X size={15} /></button>
              </li>
            ))}
          </ul>
          <label className={`mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border-strong bg-background px-3 text-xs font-medium text-ink-muted hover:border-brand hover:text-brand ${subindo ? "pointer-events-none opacity-70" : ""}`}>
            {subindo ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Paperclip size={14} aria-hidden="true" />}
            {subindo ? "Anexando…" : "Anexar arquivo"}
            <input type="file" multiple accept={ACEITA_ANEXOS} className="sr-only" onChange={(e) => { void anexar(e.target.files); e.target.value = ""; }} />
          </label>
        </div>

        {exemplo && (
          <div className="rounded-xl border border-border/60 bg-background p-3">
            <p className="text-[11px] font-medium text-ink-muted">Prévia para {exemplo.nome}</p>
            <p className="mt-1 break-words text-sm font-semibold text-ink">{aplicarCampos(assunto, exemplo) || "(sem assunto)"}</p>
            <div className="mt-2 max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-sm text-ink">{aplicarCampos(mensagem, exemplo)}</div>
          </div>
        )}

        {erro && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{erro}</p>}
        {info && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{info}</p>}

        {progresso ? (
          <div className="rounded-xl border border-border/60 bg-background p-3" role="status">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              {progresso.terminou ? <CheckCircle2 size={16} className="text-emerald-700" /> : <Loader2 size={16} className="animate-spin text-brand" />}
              {progresso.terminou ? "Envio concluído" : "Enviando… não feche esta tela"}
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-border/60">
              <div className="h-full bg-brand transition-all" style={{ width: `${progresso.total ? ((progresso.enviados + progresso.erros) / progresso.total) * 100 : 0}%` }} />
            </div>
            <p className="mt-1 text-xs tabular-nums text-ink-muted">{progresso.enviados} enviado(s) · {progresso.erros} com erro · {progresso.pendentes} na fila · {progresso.total} no total</p>
            {progresso.terminou && (
              <button type="button" onClick={() => setProgresso(null)} className={`${SECONDARY_BUTTON_CLASS} mt-2 min-h-11`}>Escrever outro comunicado</button>
            )}
          </div>
        ) : confirmando ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
            <p className="text-sm font-semibold text-amber-950">Enviar agora para {marcados.length} pessoa(s)?</p>
            <p className="mt-1 text-xs text-amber-900">Cada pessoa recebe um e-mail separado{anexos.length ? `, com ${anexos.length} anexo(s)` : ""}. Depois de enviado não dá para desfazer.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => void confirmarEnvio()} className={`${PRIMARY_BUTTON_CLASS} min-h-11`}><Send size={15} /> Confirmar envio</button>
              <button type="button" onClick={() => setConfirmando(false)} className={`${SECONDARY_BUTTON_CLASS} min-h-11`}>Voltar</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={testando || subindo} onClick={() => void enviarTeste()} className={`${SECONDARY_BUTTON_CLASS} min-h-11 disabled:opacity-50`}>
              {testando ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />} Enviar teste para mim
            </button>
            <button type="button" disabled={subindo || marcados.length === 0} onClick={() => { setInfo(null); if (conferir()) setConfirmando(true); }} className={`${PRIMARY_BUTTON_CLASS} min-h-11 disabled:opacity-50`}>
              <Send size={15} /> Enviar para {marcados.length} pessoa(s)
            </button>
            {emailTeste && <p className="w-full text-[11px] text-ink-muted">O teste vai só para {emailTeste}, com os dados da primeira pessoa marcada.</p>}
          </div>
        )}
      </section>

      {/* histórico */}
      <section className="min-w-0 rounded-2xl border border-border/70 bg-surface p-4 shadow-sm sm:p-5 xl:col-span-2" aria-labelledby="historico">
        <h2 id="historico" className="text-sm font-semibold text-ink">Enviados</h2>
        {historico.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">Nenhum comunicado enviado ainda.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border/60">
            {historico.map((h) => {
              const conta = (s: string) => h.envios.filter((e) => e.situacao === s).length;
              const pendentes = conta("pendente") + conta("enviando");
              const erros = conta("erro");
              return (
                <li key={h.id} className="py-3">
                  <details>
                    <summary className="cursor-pointer list-none">
                      <span className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="min-w-0 break-words text-sm font-medium text-ink">{h.assunto}</span>
                        <span className="text-xs tabular-nums text-ink-muted">{dataHora(h.criado_em)}</span>
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {ROTULO_PUBLICO[h.publico] ?? h.publico} · {conta("enviado")} de {h.envios.length} enviado(s)
                        {erros > 0 && <span className="font-semibold text-rose-700"> · {erros} com erro</span>}
                        {pendentes > 0 && <span className="font-semibold text-amber-800"> · {pendentes} na fila</span>}
                        {h.anexos > 0 && ` · ${h.anexos} anexo(s)`}{h.autor && ` · por ${h.autor}`}
                      </span>
                    </summary>
                    <ul className="mt-2 space-y-1 rounded-lg bg-background p-3 text-xs">
                      {h.envios.map((e) => (
                        <li key={e.email} className="break-words">
                          <span className={e.situacao === "enviado" ? "text-emerald-800" : e.situacao === "erro" ? "text-rose-700" : "text-amber-800"}>
                            {e.situacao === "enviado" ? "Enviado" : e.situacao === "erro" ? "Erro" : "Na fila"}
                          </span>{" "}
                          · {e.nome} · {e.email}{e.erro && ` — ${e.erro}`}
                        </li>
                      ))}
                    </ul>
                  </details>
                  {(pendentes > 0 || erros > 0) && !enviando && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {pendentes > 0 && <button type="button" onClick={() => void processar(h.id)} className={`${SECONDARY_BUTTON_CLASS} min-h-11`}>Continuar envio</button>}
                      {erros > 0 && <button type="button" onClick={() => void processar(h.id, "reenviar_falhas")} className={`${SECONDARY_BUTTON_CLASS} min-h-11`}>Reenviar os {erros} com erro</button>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
