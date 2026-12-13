"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Search, Bell, Calendar, X, AlertTriangle, Clock3, CheckCircle2, Users } from "lucide-react";
import { BotaoEnviar } from "@/components/botao-enviar";
import { confirmarNotificacao } from "@/app/(app)/notificacoes/actions";
import { AvisosDeEntrada, type DemandaEntrada } from "@/components/avisos-de-entrada";

export interface NotificacaoTopBar {
  id: string;
  origem: "etapa" | "ferias" | "vendas" | "demanda";
  dataPrevista?: string;
  processoId: string;
  etapa: string;
  contexto: string;
  prazo: string;
  tipo: "atrasada" | "hoje" | "proxima";
  /** destino próprio (ex.: férias); sem ele, abre a etapa do processo */
  href?: string;
}

export function TopBar({
  dataFormatada,
  notificacoes = [],
  totalNotificacoes = 0,
  limparTodasAction,
  usuarioId,
  demandasEntrada = [],
  usuarioNome = "",
  dadosEntradaDisponiveis = true,
}: {
  dataFormatada: string;
  notificacoes?: NotificacaoTopBar[];
  totalNotificacoes?: number;
  limparTodasAction: () => Promise<void>;
  usuarioId: string;
  demandasEntrada?: DemandaEntrada[];
  usuarioNome?: string;
  dadosEntradaDisponiveis?: boolean;
}) {
  const router = useRouter();
  const [termo, setTermo] = useState("");
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false);
  const notificacoesRef = useRef<HTMLDialogElement>(null);
  const [filtro, setFiltro] = useState<"todas" | "prazos" | "equipe">("todas");
  const [resumoSolicitado, setResumoSolicitado] = useState(false);
  const visiveis = notificacoes.filter(aviso => {
    const equipe = aviso.href?.startsWith("/demandas/");
    return filtro === "todas" || (filtro === "equipe" ? equipe : !equipe);
  });

  function abrirNotificacoes() {
    notificacoesRef.current?.showModal();
    setNotificacoesAbertas(true);
  }

  function fecharNotificacoes() {
    notificacoesRef.current?.close();
    setNotificacoesAbertas(false);
  }

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    if (termo.trim().length < 2) return;
    router.push(`/buscar?q=${encodeURIComponent(termo.trim())}`);
  }

  return (
    <div className="flex items-center gap-3">
      {usuarioId && <AvisosDeEntrada usuarioId={usuarioId} usuarioNome={usuarioNome} dataFormatada={dataFormatada} dadosDisponiveis={dadosEntradaDisponiveis} notificacoes={notificacoes} demandas={demandasEntrada} solicitado={resumoSolicitado} suspenso={notificacoesAbertas} aoFechar={() => setResumoSolicitado(false)} aoAbrirNotificacoes={abrirNotificacoes} />}
      <form onSubmit={buscar} role="search" className="relative min-w-0 flex-1">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          type="search"
          aria-label="Buscar processo, imóvel ou cliente"
          placeholder="Buscar processo, imóvel, cliente..."
          className="min-h-11 w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-4 text-base text-ink outline-none focus:border-brand focus:bg-surface focus:ring-1 focus:ring-brand sm:text-sm"
        />
      </form>

      <div className="relative shrink-0">
        <button
          type="button"
          aria-label="Abrir notificações"
          aria-expanded={notificacoesAbertas}
          aria-controls="vitral-notificacoes-painel"
          onClick={abrirNotificacoes}
          className={`relative flex h-11 w-11 items-center justify-center rounded-lg border transition ${
            notificacoesAbertas
              ? "border-brand bg-brand-soft text-brand"
              : "border-border bg-surface text-ink-muted hover:border-brand/40 hover:text-ink"
          }`}
        >
          <Bell size={17} strokeWidth={2} />
        {totalNotificacoes > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
            {totalNotificacoes > 9 ? "9+" : totalNotificacoes}
          </span>
        )}
        </button>

        <dialog
          ref={notificacoesRef}
          id="vitral-notificacoes-painel"
          aria-labelledby="vitral-notificacoes-titulo"
          onClose={() => setNotificacoesAbertas(Boolean(notificacoesRef.current?.open))}
          onClick={(evento) => {
            if (evento.target === evento.currentTarget && evento.clientX < evento.currentTarget.getBoundingClientRect().left) fecharNotificacoes();
          }}
          className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none border-0 border-t-4 border-brand bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/35 open:flex open:flex-col sm:w-[455px]"
        >
            <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <h2 id="vitral-notificacoes-titulo" className="text-lg font-bold text-ink">Notificações</h2>
                <p className="text-xs text-ink-muted">Prazos importantes e demandas da equipe</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
              {totalNotificacoes > 0 && (
                <form
                  action={limparTodasAction}
                  onSubmit={fecharNotificacoes}
                >
                  <BotaoEnviar
                    textoEnviando="Limpando…"
                    className="min-h-11 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand-soft"
                  >
                    Limpar tudo
                  </BotaoEnviar>
                </form>
              )}
              <button type="button" aria-label="Fechar notificações" onClick={fecharNotificacoes} className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-background"><X size={18} /></button>
              </div>
            </div>

            <div className="space-y-2 border-b border-border px-4 py-2">
              <p className="text-xs text-ink-muted"><strong className="text-ink">{totalNotificacoes}</strong> pendentes</p>
              <div role="group" aria-label="Filtrar notificações" className="flex flex-wrap gap-2">
                {([{ id: "todas", label: "Todas" }, { id: "prazos", label: "Prazos e avisos" }, { id: "equipe", label: "Equipe" }] as const).map(opcao => (
                  <button key={opcao.id} type="button" aria-pressed={filtro === opcao.id} onClick={() => setFiltro(opcao.id)} className="min-h-10 rounded-lg border border-border px-3 text-xs font-semibold text-ink-muted hover:bg-background aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand">{opcao.label}</button>
                ))}
              </div>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4">
              {visiveis.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 size={21} />
                  </span>
                  <p className="mt-3 text-sm font-medium text-ink">{notificacoes.length ? "Nenhuma notificação neste filtro" : "Tudo em dia"}</p>

                </div>
              ) : (
                visiveis.map((notificacao) => {
                  const atrasada = notificacao.tipo === "atrasada";
                  const venceHoje = notificacao.tipo === "hoje";
                  const equipe = notificacao.href?.startsWith("/demandas/");
                  const Icone = equipe ? Users : atrasada ? AlertTriangle : Clock3;
                  return (
                    <div key={notificacao.origem + ":" + notificacao.id} className="flex min-w-0 items-center rounded-xl border border-border">
                    <Link
                      href={notificacao.href ?? `/processos/${notificacao.processoId}#etapa-${notificacao.id}`}
                      onClick={fecharNotificacoes}
                      className="flex min-h-14 min-w-0 flex-1 gap-3 rounded-xl p-3 transition hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
                    >
                      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        equipe ? "bg-brand-soft text-brand" : atrasada
                          ? "bg-rose-50 text-rose-600"
                          : venceHoje
                            ? "bg-amber-50 text-amber-700"
                            : "bg-sky-50 text-sky-700"
                      }`}>
                        <Icone size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-sm font-medium text-ink">{notificacao.etapa}</span>
                        <span className="mt-0.5 block break-words text-xs text-ink-muted">{notificacao.contexto}</span>
                        <span className={`mt-1 block text-xs font-medium ${
                          equipe ? "text-brand" : atrasada ? "text-rose-600" : venceHoje ? "text-amber-700" : "text-sky-700"
                        }`}>
                          {notificacao.prazo}
                        </span>
                      </span>
                    </Link>
                    <form action={confirmarNotificacao} className="mr-2 shrink-0">
                      <input type="hidden" name="origem" value={notificacao.origem} />
                      <input type="hidden" name="id" value={notificacao.id} />
                      {notificacao.dataPrevista && <input type="hidden" name="data_prevista" value={notificacao.dataPrevista} />}
                      <BotaoEnviar aria-label={"Dar OK: " + notificacao.etapa} textoEnviando="…" className="min-h-11 min-w-11 rounded-lg border border-border px-2 text-xs font-semibold text-brand hover:bg-brand-soft">OK</BotaoEnviar>
                    </form>
                    </div>
                  );
                })
              )}
            </div>
          {usuarioId && (
            <footer className="border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button type="button" className="min-h-11 rounded-lg border border-border px-3 text-xs font-semibold text-brand hover:bg-brand-soft" onClick={() => { fecharNotificacoes(); setResumoSolicitado(true); }}>Resumo do dia</button>
            </footer>
          )}
        </dialog>
      </div>

      <div className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-ink-muted sm:flex">
        <Calendar size={15} strokeWidth={2} />
        <span className="max-w-52 truncate xl:max-w-none">{dataFormatada}</span>
      </div>
    </div>
  );
}
