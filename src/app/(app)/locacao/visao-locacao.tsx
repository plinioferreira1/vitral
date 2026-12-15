import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, ClipboardList, House, KeyRound, Wallet, TrendingUp } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CARD_CLASS } from "@/components/ui/styles";

import { obterAcompanhamentoLocacao } from "@/lib/inicio-v08";
import type { createClient } from "@/lib/supabase/server";
import { carregarPainel, carregarPermissoes } from "./debitos/dados";

type Banco = Awaited<ReturnType<typeof createClient>>;

export async function carregarVisaoLocacao(db: Banco, tenantId: string, usuarioId: string, nivel: string, hoje: string) {
  const [carteira, permissoes, vinculos] = await Promise.all([
    obterAcompanhamentoLocacao(db, tenantId, hoje),
    carregarPermissoes(db, usuarioId, nivel),
    (db as unknown as SupabaseClient).from("tarefas_mensais").select("recorrencia_demanda_id")
      .eq("tenant_id", tenantId).not("recorrencia_demanda_id", "is", null),
  ]);
  const ids = (vinculos.data ?? []).map(v => v.recorrencia_demanda_id as string);
  const [painel, demandas] = await Promise.all([
    permissoes.ver ? carregarPainel(db, tenantId, hoje.slice(0, 7) + "-01") : null,
    ids.length ? db.from("demandas").select("id,titulo,prazo,status").eq("tenant_id", tenantId)
      .in("recorrencia_id", ids).is("excluida_em", null).neq("status", "concluida")
      .lte("prazo", hoje).order("prazo").limit(6) : { data: [] },
  ]);
  return { carteira, painel, demandas: demandas.data ?? [], temVinculos: ids.length > 0 };
}

const dataBR = (data: string | null) => data ? data.split("-").reverse().join("/") : "Sem prazo";
const moeda = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function VisaoLocacao({ visao, ativos, gestor, rescisoes, vencidos }: {
  visao: Awaited<ReturnType<typeof carregarVisaoLocacao>> | null;
  ativos: number;
  gestor: boolean;
  rescisoes: number | null;
  vencidos: { id: string; titulo: string; data: string }[];
}) {
  const carteira = visao?.carteira;
  const painel = visao?.painel;
  const confirmados = painel?.linhas.filter(l => l.fila.confirmado) ?? [];
  const aConferir = painel?.linhas.filter(l => l.fila.pendente).length ?? 0;
  const total = painel?.linhas.reduce((s, l) => s + Math.round(l.fila.valorOrigem * 100), 0) ?? 0;
  const recuperar = painel?.linhas.reduce((s, l) => s + Math.round(l.fila.valorRecuperar * 100), 0) ?? 0;
  const atencao = [
    ...vencidos.slice(0, 4).map(c => ({ chave: "vencido-" + c.id, nome: c.titulo, acao: dataBR(c.data), href: "/locacao/" + c.id, rotulo: "Vigência encerrada no cadastro", Icone: AlertTriangle, cor: "text-rose-700" })),
    ...confirmados.slice(0, 4).map(l => ({ chave: "debito-" + l.contratoId, nome: l.imovel, acao: l.fila.valorOrigem ? moeda(l.fila.valorOrigem) : "Valor a apurar", href: "/locacao/debitos?detalhe=" + l.contratoId, rotulo: "Débito confirmado", Icone: AlertTriangle, cor: "text-rose-700" })),
    ...(carteira?.renovacoes.slice(0, 3) ?? []).map(c => ({ chave: "renovar-" + c.id, nome: c.titulo, acao: dataBR(c.data), href: "/locacao/" + c.id, rotulo: "Revisar renovação", Icone: CalendarClock, cor: "text-amber-700" })),
    ...(carteira?.reajustes.slice(0, 3) ?? []).map(c => ({ chave: "reajustar-" + c.id, nome: c.titulo, acao: dataBR(c.data), href: "/locacao/" + c.id, rotulo: "Conferir reajuste", Icone: CalendarClock, cor: "text-amber-700" })),
  ];
  const agenda = [
    ...(carteira?.reajustes ?? []).map(c=>({...c,tipo:"Reajuste",classe:"bg-amber-50 text-amber-800"})),
    ...(carteira?.renovacoes ?? []).map(c=>({...c,tipo:"Renovação",classe:"bg-emerald-50 text-emerald-800"})),
  ].sort((a,b)=>a.data.localeCompare(b.data));
  return (
    <div className="w-full min-w-0 space-y-4">
      <section aria-label="Carteira em números" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { titulo: "Contratos ativos", valor: ativos, href: "/locacao?aba=contratos", Icone: House, classe:"border-t-sky-600 text-sky-700 bg-sky-50", sub:"Carteira em acompanhamento" },
          { titulo: "Reajustes do mês", valor: carteira?.reajustes.length ?? "—", href: "/locacao?aba=agenda", Icone: TrendingUp, classe:"border-t-amber-600 text-amber-700 bg-amber-50", sub:"Aniversários a conferir" },
          { titulo: "Próximas renovações", valor: carteira?.renovacoes.length ?? "—", href: "/locacao?aba=agenda", Icone: CalendarClock, classe:"border-t-emerald-600 text-emerald-700 bg-emerald-50", sub:"Próximos 60 dias" },
          { titulo: "Rescisões em andamento", valor: rescisoes ?? "—", href: "/locacao?aba=rescisao", Icone: KeyRound, classe:"border-t-brand text-brand bg-brand-soft", sub:"Processos de saída" },
        ].map(({ titulo, valor, href, Icone, classe, sub }) => <Link key={titulo} href={href} className={CARD_CLASS + " border-t-[3px] px-4 py-3 hover:border-brand/50 " + classe.split(" ")[0]}>
          <p className="flex items-center gap-2 text-xs font-semibold text-ink-muted"><span className={"inline-flex shrink-0 rounded-lg p-2 "+classe.split(" ").slice(1).join(" ")}><Icone size={16} aria-hidden /></span>{titulo}</p>
          <div className="mt-2 text-[28px] font-bold leading-none tabular-nums text-ink">{valor}</div>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink-muted">{sub}<ArrowRight size={14} className="shrink-0 text-brand" aria-hidden /></div>
        </Link>)}
      </section>
      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <section id="locacao-precisa-atencao" className={CARD_CLASS + " scroll-mt-4 overflow-hidden border-t-[3px] border-t-rose-700"}>
        <header className="flex items-center justify-between gap-2 border-b border-border bg-rose-50/50 px-4 py-3"><h2 className="flex items-center gap-2 text-sm font-bold text-rose-800"><span className="rounded-lg bg-rose-100 p-2"><AlertTriangle size={17}/></span>Precisa de atenção</h2><Link href="/locacao?aba=agenda" className="text-xs font-semibold text-brand hover:underline">Agenda ↗</Link></header>
        <ul className="divide-y divide-border">
          {atencao.slice(0,4).map(({ chave, nome, acao, href, rotulo, Icone, cor }) => <li key={chave}>
            <Link href={href} className="flex min-h-[61px] items-center gap-3 px-4 py-2.5 hover:bg-background">
              <span className={"rounded-lg bg-background p-2 "+cor}><Icone size={17} className="shrink-0" aria-hidden /></span>
              <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold">{nome}</span><span className={"text-xs " + cor}>{rotulo}</span></span>
              <span className="text-right text-xs font-medium text-ink-muted">{acao}</span>
            </Link>
          </li>)}
        </ul>
        {!atencao.length && <p className="p-4 text-sm text-ink-muted">{visao ? "Nenhuma pendência neste recorte." : "Indicadores temporariamente indisponíveis."}</p>}
        {(carteira?.semInicio || carteira?.semFim) ? <Link href="/locacao?aba=agenda#vigencias-pendentes" className="block border-t border-border px-4 py-3 text-xs font-semibold text-brand hover:underline">
          Conferir vigências: {carteira.semInicio} sem início · {carteira.semFim} sem fim
        </Link> : null}
      </section>
      <section className={CARD_CLASS + " overflow-hidden border-t-[3px] border-t-brand"}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-brand-soft/40 px-4 py-3"><h2 className="flex items-center gap-2 text-sm font-bold text-brand"><span className="rounded-lg bg-brand-soft p-2"><ClipboardList size={17}/></span>Demandas da Locação</h2><Link href="/demandas" className="text-xs font-semibold text-brand hover:underline">Abrir demandas ↗</Link></header>
        {visao?.demandas.length ? <ul className="divide-y divide-border">
          {visao.demandas.map(d => <li key={d.id}><Link href={"/demandas/" + d.id} className="flex min-h-[61px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm hover:bg-background"><span className="min-w-0 flex-1 font-medium">{d.titulo}</span><span className="text-xs text-ink-muted">{dataBR(d.prazo)}</span><ArrowRight size={14} className="text-brand"/></Link></li>)}
        </ul> : <p className="p-4 text-xs text-ink-muted">{visao ? visao.temVinculos ? "Nenhuma demanda de Locação vencida ou prevista para hoje." : "As rotinas aparecem aqui depois de vinculadas a um responsável em Demandas." : "Não foi possível consultar as demandas."}</p>}
        {gestor && <Link href="/tarefas-recorrentes" className="block border-t border-border px-4 py-3 text-xs font-semibold text-brand hover:underline">Configurar responsáveis pelas rotinas</Link>}
      </section>
      <section className={CARD_CLASS + " overflow-hidden border-t-[3px] border-t-amber-600"}>
        <header className="flex items-center justify-between gap-2 border-b border-border bg-amber-50/50 px-4 py-3"><h2 className="flex items-center gap-2 text-sm font-bold text-amber-800"><span className="rounded-lg bg-amber-100 p-2"><CalendarClock size={17}/></span>Agenda contratual</h2><Link href="/locacao?aba=agenda" className="text-xs font-semibold text-brand hover:underline">Abrir agenda ↗</Link></header>
        {agenda.length ? <ul className="divide-y divide-border">{agenda.slice(0,4).map(c=><li key={c.tipo+c.id}><Link href={"/locacao/"+c.id} className="flex min-h-[61px] items-center gap-3 px-4 py-2.5 hover:bg-background"><span className="rounded-lg bg-amber-50 px-2 py-2 text-xs font-bold whitespace-nowrap text-amber-800">{dataBR(c.data).slice(0,5)}</span><span className="min-w-0 flex-1 break-words text-sm font-medium">{c.titulo}</span><span className={"rounded-full px-2 py-1 text-[10px] font-bold "+c.classe}>{c.tipo}</span></Link></li>)}</ul> : <p className="p-4 text-sm text-ink-muted">{carteira ? "Nenhum aniversário ou vencimento neste recorte." : "Agenda temporariamente indisponível."}</p>}
      </section>
      {painel && <section className={CARD_CLASS + " overflow-hidden border-t-[3px] border-t-sky-600"}>
        <header className="flex items-center justify-between gap-2 border-b border-border bg-sky-50/50 px-4 py-3"><h2 className="flex items-center gap-2 text-sm font-bold text-sky-800"><span className="rounded-lg bg-sky-100 p-2"><Wallet size={17}/></span>Controle de débitos</h2><Link href="/locacao/debitos" className="text-xs font-semibold text-brand hover:underline">Abrir controle ↗</Link></header>
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-3">
          <Link href="/locacao/debitos?situacao=confirmado" className="min-w-0 text-sm hover:underline"><span className="block text-xs text-ink-muted">Em aberto na origem</span><strong className="mt-1 block break-words text-lg text-rose-700">{painel.saldosDisponiveis ? moeda(total / 100) : "Indisponível"}{painel.saldosDisponiveis && confirmados.some(l => l.fila.faltaValor) ? " + a apurar" : ""}</strong></Link>
          <Link href="/locacao/debitos?situacao=recuperar" className="min-w-0 text-sm hover:underline"><span className="block text-xs text-ink-muted">A recuperar</span><strong className="mt-1 block text-lg">{painel.saldosDisponiveis ? moeda(recuperar / 100) : "Indisponível"}</strong></Link>
          <Link href="/locacao/debitos?situacao=conferir" className="text-sm hover:underline"><span className="block text-xs text-ink-muted">Unidades a conferir</span><strong className="mt-1 block text-lg">{aConferir}</strong></Link>
        </div>
        <Link href="/locacao/debitos?situacao=confirmado" className="flex min-h-[61px] items-center gap-3 px-4 py-3 hover:bg-background"><span className="rounded-lg bg-rose-50 p-2 text-rose-700"><AlertTriangle size={17}/></span><span className="min-w-0 flex-1"><strong className="text-sm">Débitos confirmados</strong><span className="block text-xs text-ink-muted">Condomínio, IPTU e TLP</span></span><span className="rounded-full bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700">{confirmados.length}</span></Link>
        <p className="border-t border-border px-4 py-3 text-xs text-ink-muted">Encargos do imóvel · não inclui aluguéis ou repasses do Rentzapp.</p>
      </section>}
      </div>
    </div>
  );
}
