import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, ClipboardList, House } from "lucide-react";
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

export function VisaoLocacao({ visao, ativos, gestor }: {
  visao: Awaited<ReturnType<typeof carregarVisaoLocacao>> | null;
  ativos: number;
  gestor: boolean;
}) {
  const carteira = visao?.carteira;
  const painel = visao?.painel;
  const confirmados = painel?.linhas.filter(l => l.fila.confirmado) ?? [];
  const aConferir = painel?.linhas.filter(l => l.fila.pendente).length ?? 0;
  const total = painel?.linhas.reduce((s, l) => s + Math.round(l.fila.valorOrigem * 100), 0) ?? 0;
  const recuperar = painel?.linhas.reduce((s, l) => s + Math.round(l.fila.valorRecuperar * 100), 0) ?? 0;
  const demandaHref = "/demandas";
  const atencao = [
    ...confirmados.slice(0, 4).map(l => ({ chave: "debito-" + l.contratoId, nome: l.imovel, acao: l.fila.valorOrigem ? moeda(l.fila.valorOrigem) : "Valor a apurar", href: "/locacao/debitos?detalhe=" + l.contratoId, rotulo: "Débito confirmado", Icone: AlertTriangle, cor: "text-rose-700" })),
    ...(carteira?.renovacoes.slice(0, 3) ?? []).map(c => ({ chave: "renovar-" + c.id, nome: c.titulo, acao: dataBR(c.data), href: "/locacao/" + c.id, rotulo: "Revisar renovação", Icone: CalendarClock, cor: "text-brand" })),
    ...(carteira?.reajustes.slice(0, 3) ?? []).map(c => ({ chave: "reajustar-" + c.id, nome: c.titulo, acao: dataBR(c.data), href: "/locacao/" + c.id, rotulo: "Conferir reajuste", Icone: CalendarClock, cor: "text-brand" })),
  ];
  return (
    <div className="space-y-4">
      <section id="locacao-precisa-atencao" className={CARD_CLASS + " scroll-mt-4 overflow-hidden border-t-[3px] border-t-brand"}>
        <h2 className="bg-brand-soft/45 px-4 py-3 text-sm font-bold text-brand">Precisa de atenção</h2>
        <ul className="divide-y divide-border">
          {atencao.map(({ chave, nome, acao, href, rotulo, Icone, cor }) => <li key={chave}>
            <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-background">
              <Icone size={17} className={"shrink-0 " + cor} aria-hidden />
              <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold">{nome}</span><span className={"text-xs " + cor}>{rotulo}</span></span>
              <span className="text-right text-xs font-medium text-ink-muted">{acao}</span>
              <ArrowRight size={14} className="shrink-0 text-brand" aria-hidden />
            </Link>
          </li>)}
        </ul>
        {!atencao.length && <p className="p-4 text-sm text-ink-muted">{visao ? "Nenhum débito confirmado, reajuste ou renovação no recorte atual." : "Indicadores temporariamente indisponíveis."}</p>}
        {(carteira?.semInicio || carteira?.semFim) ? <Link href="/locacao?aba=contratos" className="block border-t border-border px-4 py-3 text-xs font-semibold text-brand hover:underline">
          Conferir vigências: {carteira.semInicio} sem início · {carteira.semFim} sem fim
        </Link> : null}
      </section>
      <section aria-label="Carteira em números" className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        {[
          { titulo: "Contratos ativos", valor: ativos, href: "/locacao?aba=contratos", Icone: House },
          { titulo: "Reajustes do mês", valor: carteira?.reajustes.length ?? "—", href: "#locacao-precisa-atencao", Icone: CalendarClock },
          { titulo: "Renovações nos próximos 60 dias", valor: carteira?.renovacoes.length ?? "—", href: "#locacao-precisa-atencao", Icone: CalendarClock },
        ].map(({ titulo, valor, href, Icone }) => <Link key={titulo} href={href} className={CARD_CLASS + " px-3 py-2.5 hover:border-brand/50"}>
          <p className="flex items-center gap-2 text-xs text-ink-muted"><Icone size={15} aria-hidden />{titulo}</p>
          <p className="mt-1 text-xl font-bold tabular-nums">{valor}</p>
        </Link>)}
      </section>
      {painel && <section className={CARD_CLASS + " p-4"}>
        <h2 className="mb-2 text-sm font-semibold">Inadimplências</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Link href="/locacao/debitos?situacao=confirmado" className="text-sm hover:underline"><span className="block text-xs text-ink-muted">Em aberto na origem</span><strong>{painel.saldosDisponiveis ? moeda(total / 100) : "Indisponível"}{painel.saldosDisponiveis && confirmados.some(l => l.fila.faltaValor) ? " + a apurar" : ""}</strong></Link>
          <Link href="/locacao/debitos?situacao=recuperar" className="text-sm hover:underline"><span className="block text-xs text-ink-muted">A recuperar pela Sacra</span><strong>{painel.saldosDisponiveis ? moeda(recuperar / 100) : "Indisponível"}</strong></Link>
          <Link href="/locacao/debitos?situacao=conferir" className="text-sm hover:underline"><span className="block text-xs text-ink-muted">Unidades a conferir</span><strong>{aConferir}</strong></Link>
        </div>
      </section>}
      <section className={CARD_CLASS + " overflow-hidden"}>
        <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><h2 className="flex items-center gap-2 text-sm font-semibold"><ClipboardList size={16} aria-hidden />Demandas da Locação</h2><Link href={demandaHref} className="text-xs font-semibold text-brand hover:underline">Abrir Demandas</Link></header>
        {visao?.demandas.length ? <ul className="divide-y divide-border border-t border-border">
          {visao.demandas.map(d => <li key={d.id}><Link href={"/demandas/" + d.id} className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm hover:bg-background"><span>{d.titulo}</span><span className="text-xs text-ink-muted">{dataBR(d.prazo)}</span></Link></li>)}
        </ul> : <p className="border-t border-border px-4 py-3 text-xs text-ink-muted">{visao ? visao.temVinculos ? "Nenhuma demanda de Locação vencida ou prevista para hoje." : "As rotinas aparecem aqui depois de vinculadas a um responsável em Demandas." : "Não foi possível consultar as demandas."}</p>}
        {gestor && <Link href="/tarefas-recorrentes" className="block border-t border-border px-4 py-3 text-xs font-semibold text-brand hover:underline">Configurar responsáveis pelas rotinas</Link>}
      </section>
    </div>
  );
}
