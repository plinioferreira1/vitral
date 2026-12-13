"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Search, Bell, Calendar, X, AlertTriangle, Clock3, CheckCircle2, Users, CalendarDays, CheckCheck, ChevronRight, Sun } from "lucide-react";
import { BotaoEnviar } from "@/components/botao-enviar";
import { confirmarNotificacao } from "@/app/(app)/notificacoes/actions";
import { AvisosDeEntrada, type DemandaEntrada } from "@/components/avisos-de-entrada";
import { grupoNotificacao, filtrarNotificacoes, contarNotificacoes, type FiltroNotificacao } from "@/lib/notificacoes-v08";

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
  const [filtro, setFiltro] = useState<FiltroNotificacao>("todas");
  const [buscaAvisos, setBuscaAvisos] = useState("");
  const [confirmarLimpeza, setConfirmarLimpeza] = useState(false);
  const [resumoSolicitado, setResumoSolicitado] = useState(false);
  const visiveis = filtrarNotificacoes(notificacoes, filtro, buscaAvisos);
  const contagens = contarNotificacoes(notificacoes);
  const grupos = [
    { id: "atrasadas", label: "Vencidas", Icone: AlertTriangle, borda: "border-t-rose-600", cabecalho: "bg-rose-50 text-rose-800", icone: "bg-rose-100 text-rose-700", metrica: "border-rose-200 bg-rose-50 text-rose-800" },
    { id: "hoje", label: "Para hoje", Icone: Clock3, borda: "border-t-gold", cabecalho: "bg-gold-soft/45 text-amber-800", icone: "bg-gold-soft text-amber-800", metrica: "border-amber-200 bg-amber-50 text-amber-800" },
    { id: "proximas", label: "Próximos avisos", Icone: CalendarDays, borda: "border-t-sky-600", cabecalho: "bg-sky-50 text-sky-800", icone: "bg-sky-100 text-sky-800", metrica: "border-sky-200 bg-sky-50 text-sky-800" },
    { id: "equipe", label: "Equipe", Icone: Users, borda: "border-t-brand", cabecalho: "bg-brand-soft/45 text-brand", icone: "bg-brand-soft text-brand", metrica: "border-brand/20 bg-brand-soft/60 text-brand" },
  ] as const;

  function abrirNotificacoes() {
    setFiltro("todas");
    setBuscaAvisos("");
    setConfirmarLimpeza(false);
    notificacoesRef.current?.showModal();
    setNotificacoesAbertas(true);
  }

  function fecharNotificacoes() {
    notificacoesRef.current?.close();
    setNotificacoesAbertas(false);
    setConfirmarLimpeza(false);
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
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
            {totalNotificacoes > 99 ? "99+" : totalNotificacoes}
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
          className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none border-0 border-t-4 border-brand bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/35 open:flex open:flex-col sm:w-[480px]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Bell size={20}/></span>
              <div className="min-w-0">
                <h2 id="vitral-notificacoes-titulo" className="text-lg font-bold leading-tight text-ink">Notificações</h2>
                <p className="mt-0.5 text-xs text-ink-muted">Prazos, lembretes e demandas da equipe.</p>
              </div>
            </div>
            <button type="button" aria-label="Fechar notificações" onClick={fecharNotificacoes} className="grid size-11 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-background"><X size={19}/></button>
          </header>
          <div className="space-y-3 border-b border-border bg-surface px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-ink-muted" aria-live="polite"><strong className="num text-ink">{totalNotificacoes}</strong> pendentes</p>
              {totalNotificacoes > 0 && <button type="button" aria-expanded={confirmarLimpeza} aria-controls="confirmar-limpeza-notificacoes" onClick={() => setConfirmarLimpeza(v => !v)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-brand hover:bg-brand-soft"><CheckCheck size={16}/> Limpar tudo</button>}
            </div>
            {confirmarLimpeza && totalNotificacoes > 0 && <div id="confirmar-limpeza-notificacoes" className="rounded-xl border border-brand/20 bg-brand-soft/45 p-3">
              <p className="text-sm font-semibold text-brand">Confirmar todos os avisos?</p>
              <p className="mt-1 text-xs text-ink-muted">Isso limpa seu sino, mas não conclui nem exclui processos ou demandas.</p>
              <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
                <button type="button" onClick={() => setConfirmarLimpeza(false)} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink-muted">Cancelar</button>
                <form action={limparTodasAction} onSubmit={fecharNotificacoes}>
                  <BotaoEnviar textoEnviando="Limpando…" className="min-h-11 rounded-lg bg-brand px-3 text-xs font-semibold text-white">Confirmar limpeza</BotaoEnviar>
                </form>
              </div>
            </div>}
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Filtrar por prioridade">
              {grupos.map(({id,label,Icone,metrica}) => <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(filtro === id ? "todas" : id)} className={`flex min-h-14 items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition hover:brightness-95 aria-pressed:ring-2 aria-pressed:ring-brand ${metrica}`}>
                <span><strong className="num block text-xl font-bold leading-none">{contagens[id]}</strong><span className="mt-1 block text-xs font-semibold">{label}</span></span><Icone size={17} className="shrink-0"/>
              </button>)}
            </div>
            <div className="flex gap-1.5" role="group" aria-label="Filtrar notificações">
              {([{ id: "todas", label: "Todas" }, { id: "prazos", label: "Prazos e avisos" }, { id: "equipe", label: "Equipe" }] as const).map(opcao => <button key={opcao.id} type="button" aria-pressed={filtro === opcao.id} onClick={() => setFiltro(opcao.id)} className="min-h-11 flex-1 rounded-lg border border-border px-2 text-xs font-semibold text-ink-muted hover:bg-background aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand">{opcao.label}</button>)}
            </div>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"/>
              <input type="search" value={buscaAvisos} onChange={e => setBuscaAvisos(e.target.value)} aria-label="Buscar notificações" placeholder="Buscar aviso, imóvel ou demanda..." className="min-h-11 w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-base text-ink outline-none focus:border-brand focus:ring-1 focus:ring-brand sm:text-sm"/>
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-background p-4">
            {!dadosEntradaDisponiveis && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Os avisos não carregaram por completo. Atualize a página para consultar novamente.</p>}
            {visiveis.length === 0 ? <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-6 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle2 size={23}/></span>
              <p className="mt-3 text-sm font-semibold text-ink">{notificacoes.length ? "Nenhum aviso neste filtro" : dadosEntradaDisponiveis ? "Tudo em dia" : "Avisos indisponíveis"}</p>
              {notificacoes.length > 0 && <button type="button" onClick={() => {setFiltro("todas");setBuscaAvisos("");}} className="mt-2 min-h-11 text-xs font-semibold text-brand">Ver todas as notificações</button>}
              {!notificacoes.length && dadosEntradaDisponiveis && <p className="mt-1 text-xs text-ink-muted">As pendências permanecem nos módulos.</p>}
            </div> : grupos.map(({id,label,Icone,borda,cabecalho,icone}) => {
              const itens=visiveis.filter(n => grupoNotificacao(n)===id);
              if (!itens.length) return null;
              return <section key={id} className={`overflow-hidden rounded-xl border border-border border-t-[3px] bg-surface shadow-sm ${borda}`}>
                <header className={`flex min-h-11 items-center justify-between gap-2 px-3 py-2 ${cabecalho}`}>
                  <h3 className="flex items-center gap-2 text-xs font-bold"><Icone size={16}/>{label}</h3><span className="num rounded-full px-2 text-xs font-bold">{itens.length}</span>
                </header>
                {itens.map(notificacao => <div key={notificacao.origem + ":" + notificacao.id} className="flex min-w-0 items-center gap-1 border-t border-border">
                  <Link href={notificacao.href ?? `/processos/${notificacao.processoId}#etapa-${notificacao.id}`} onClick={fecharNotificacoes} className="flex min-h-14 min-w-0 flex-1 items-start gap-2.5 px-3 py-3 hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand">
                    <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${icone}`}><Icone size={16}/></span>
                    <span className="min-w-0 flex-1"><strong className="block break-words text-sm font-semibold leading-snug text-ink">{notificacao.etapa}</strong><small className="mt-0.5 block break-words text-xs text-ink-muted">{notificacao.contexto}</small><small className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${icone}`}>{notificacao.prazo}</small></span>
                    <ChevronRight size={15} className="mt-1 shrink-0 text-ink-muted"/>
                  </Link>
                  <form action={confirmarNotificacao} className="mr-2 shrink-0">
                    <input type="hidden" name="origem" value={notificacao.origem}/>
                    <input type="hidden" name="id" value={notificacao.id}/>
                    {notificacao.dataPrevista && <input type="hidden" name="data_prevista" value={notificacao.dataPrevista}/>}
                    <BotaoEnviar aria-label={"Dar OK: " + notificacao.etapa} textoEnviando="…" className="min-h-11 min-w-11 rounded-lg border border-border px-2 text-xs font-semibold text-brand hover:bg-brand-soft">OK</BotaoEnviar>
                  </form>
                </div>)}
              </section>;
            })}
          </div>
          {usuarioId && <footer className="border-t border-border bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button type="button" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-brand hover:bg-brand-soft" onClick={() => {fecharNotificacoes();setResumoSolicitado(true);}}><Sun size={16}/> Resumo do dia</button>
          </footer>}
        </dialog>
      </div>

      <div className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-ink-muted sm:flex">
        <Calendar size={15} strokeWidth={2} />
        <span className="max-w-52 truncate xl:max-w-none">{dataFormatada}</span>
      </div>
    </div>
  );
}
