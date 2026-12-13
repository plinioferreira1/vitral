import { NavegacaoContexto } from "@/components/navegacao-contexto";
import { NAVEGACAO_VENDAS } from "@/lib/vendas/navegacao";
import { PRIMARY_BUTTON_CLASS } from "@/components/ui/styles";
import { LinkAjuda } from "@/components/link-ajuda";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { PainelResumoProcessos } from "@/components/painel-resumo-processos";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getEventosCalendario } from "@/lib/queries";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { CalendarioGrid } from "@/components/calendario-grid";
import type { ProcessoRow } from "@/components/tabela-processos";
import { ListaFinanciamentos, type AcompanhamentoFinanciamento } from "@/components/lista-financiamentos";
import { etapasAtuais, type EtapaAcompanhamento } from "@/lib/acompanhamento-financiamentos";
import { CabecalhoSecao } from "@/components/cabecalho-secao";
import { identificacaoProcesso } from "@/lib/identificacao-processo";
import { hojeISO } from "@/lib/data-br";
import { calcularUrgencia, formatarPrazo } from "@/lib/alertas";
import { KanbanProcessos, type CardKanban } from "@/components/kanban-processos";
import { colunasKanban, etapaAtualPorProcesso } from "@/lib/kanban";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarDays,
  Columns3,
  Plus,
  CircleDollarSign,
} from "lucide-react";

type Aba = "resumo" | "andamento";
type Vista = "calendario" | "kanban" | "lista";

export default async function VendasPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; vista?: string }>;
}) {
  const { aba: abaParam, vista: vistaParam } = await searchParams;
  const aba: Aba = abaParam === "andamento" ? "andamento" : "resumo";
  const vista: Vista = vistaParam === "kanban" ? "kanban" : vistaParam === "lista" ? "lista" : "calendario";

  const supabase = await createClient();

  // Processos, eventos do calendário e usuário (já buscado pelo layout)
  // carregam em paralelo. Os eventos só são usados na aba Resumo.
  const [{ data: processos, error }, todosEventos, { usuario }] = await Promise.all([
    supabase
      .from("processos")
      .select(
        `id, numero_processo, codigo_san, tipo, status, data_criacao, data_assinatura, data_final_contrato, valor_total, valor_financiado, origem,
         imoveis ( endereco ),
         comprador:clientes!processos_comprador_id_fkey ( nome ),
         vendedor:clientes!processos_vendedor_id_fkey ( nome ),
         corretores!processos_corretor_id_fkey ( nome ), bancos ( nome ),
         indicacao:corretores!processos_indicacao_id_fkey ( nome ),
         modelos_processo ( nome )`
      )
      .eq("categoria", "venda")
      .order("criado_em", { ascending: false }),
    aba === "resumo" && vista === "calendario" ? getEventosCalendario() : Promise.resolve([]),
    getUsuarioAtual(),
  ]);

  if (error) {
    return <p className="text-sm text-rose-700">Erro ao carregar processos: {error.message}</p>;
  }

  const rows = (processos ?? []) as unknown as ProcessoRow[];
  const emAndamento = rows.filter((p) => p.status !== "concluido" && p.status !== "cancelado");
  const concluidos = rows.filter((p) => p.status === "concluido" || p.status === "cancelado");

  const idsEmAndamento = emAndamento.map((p) => p.id);
  const { data: etapasRaw, error: erroEtapas } =
    idsEmAndamento.length > 0
      ? await supabase
          .from("etapas")
          .select("id, nome, processo_id, status, data_prevista, ordem, especial, usuarios!etapas_responsavel_id_fkey ( nome )")
          .in("processo_id", idsEmAndamento)
      : { data: [] as (EtapaAcompanhamento & { id: string })[], error: null };

  const acompanhamento: Record<string, AcompanhamentoFinanciamento> = {};
  for (const [id, etapa] of Object.entries(etapasAtuais((etapasRaw ?? []) as EtapaAcompanhamento[]))) {
    acompanhamento[id] = { ...etapa, urgencia: calcularUrgencia({ status: etapa.status as "pendente" | "em_andamento" | "concluida" | "bloqueada", data_prevista: etapa.data_prevista }).urgencia };
  }

  const atrasosPorProcesso = new Map<string, number>();
  (etapasRaw ?? []).forEach((e) => {
    const { urgencia } = calcularUrgencia({
      status: e.status as "pendente" | "em_andamento" | "concluida" | "bloqueada",
      data_prevista: e.data_prevista,
    });
    if (urgencia === "atrasada") {
      atrasosPorProcesso.set(e.processo_id, (atrasosPorProcesso.get(e.processo_id) ?? 0) + 1);
    }
  });

  const eventos = todosEventos.filter((e) => e.categoria === "venda");
  const hoje = hojeISO();
  const referencia = new Date(`${hoje}T00:00:00`);
  const processosAtrasados = new Set<string>();
  const processosVencemHoje = new Set<string>();
  const processosVencemEmBreve = new Set<string>();
  const processoPorId = new Map(emAndamento.map((processo) => [processo.id, processo]));

  const prioridades = (etapasRaw ?? [])
    .filter((etapa) => etapa.status !== "concluida" && etapa.data_prevista)
    .map((etapa) => {
      const { urgencia, dias_para_vencer } = calcularUrgencia({
        status: etapa.status as "pendente" | "em_andamento" | "concluida" | "bloqueada",
        data_prevista: etapa.data_prevista,
      });
      if (urgencia === "atrasada") processosAtrasados.add(etapa.processo_id);
      if (urgencia === "vence_hoje") processosVencemHoje.add(etapa.processo_id);
      if (urgencia === "vence_em_breve") processosVencemEmBreve.add(etapa.processo_id);
      return { ...etapa, urgencia, dias_para_vencer, processo: processoPorId.get(etapa.processo_id) };
    })
    .filter((etapa) =>
      ["atrasada", "vence_hoje", "vence_em_breve"].includes(etapa.urgencia)
    )
    .sort((a, b) => a.data_prevista!.localeCompare(b.data_prevista!));

  const volumeEmNegociacao = emAndamento.reduce(
    (total, processo) => total + Number(processo.valor_total ?? 0),
    0
  );
  const volumeFormatado = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(volumeEmNegociacao);

  let cardsKanban: CardKanban[] = [];
  let colunas: string[] = [];
  if (aba === "resumo" && vista === "kanban") {
    if (usuario?.tenant_id) {
      const [colunasResult, etapaAtualMap] = await Promise.all([
        colunasKanban(supabase, usuario.tenant_id, "venda"),
        etapaAtualPorProcesso(
          supabase,
          emAndamento.map((p) => p.id)
        ),
      ]);
      colunas = colunasResult;
      cardsKanban = emAndamento.map((p) => ({
        id: p.id,
        titulo: p.imoveis?.endereco ?? identificacaoProcesso(p, "venda"),
        subtitulo: `${identificacaoProcesso(p, "venda")} · ${p.comprador?.nome ?? "Comprador não informado"} / ${p.vendedor?.nome ?? "Vendedor não informado"}`,
        etapaAtual: etapaAtualMap.get(p.id) ?? null,
        atrasos: atrasosPorProcesso.get(p.id) ?? 0,
        prazoAtual: acompanhamento[p.id]?.data_prevista ? {
          texto: formatarPrazo(calcularUrgencia({ status: acompanhamento[p.id].status as "pendente" | "em_andamento" | "concluida" | "bloqueada", data_prevista: acompanhamento[p.id].data_prevista }).dias_para_vencer),
          tom: acompanhamento[p.id].urgencia === "atrasada" ? "atrasado" as const
            : acompanhamento[p.id].urgencia === "vence_hoje" ? "hoje" as const
            : acompanhamento[p.id].urgencia === "vence_em_breve" ? "proximo" as const
            : "normal" as const,
        } : null,
      }));
    }
  }

  return (
    <div className="space-y-4">
      <CabecalhoPagina
          destaque
          titulo="Vendas"
          descricao={`${emAndamento.length} em andamento · ${rows.length} no total`}
          acao={
            <>
              <LinkAjuda assunto="Vendas" rotulo="Guias de Vendas" />
              <Link href="/processos/novo" className={PRIMARY_BUTTON_CLASS}>
                <Plus size={17} aria-hidden="true" /> Novo processo
              </Link>
            </>
          }
        />
      <NavegacaoContexto nome="Seções de Vendas" links={[{href:"/vendas?aba=resumo",label:"Visão geral"}, ...NAVEGACAO_VENDAS.map(link => link.href === "/vendas" ? {...link, href:"/vendas?aba=andamento"} : link)]} hrefAtivo={`/vendas?aba=${aba}`} />
      {aba === "resumo" ? (
        <div className="space-y-6">
          <PainelResumoProcessos categoria="venda" ativos={emAndamento.length} encerrados={concluidos.length} atrasados={processosAtrasados.size} proximos={new Set([...processosVencemHoje, ...processosVencemEmBreve]).size} hoje={processosVencemHoje.size} volume={volumeFormatado} prioridades={prioridades} />
          {erroEtapas && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Não foi possível carregar as prioridades. Atualize a página para tentar novamente.</p>}

          <section className="rounded-xl border border-border border-t-[3px] border-t-brand bg-surface p-3 shadow-sm sm:p-4">
            <CabecalhoSecao icon={vista === "calendario" ? CalendarDays : Columns3} titulo={vista === "calendario" ? "Agenda de prazos" : vista === "lista" ? "Processos ativos" : "Processos por etapa"} descricao={vista === "calendario" ? format(referencia, "MMMM yyyy", { locale: ptBR }) : "Acompanhe a etapa atual de cada venda."} />
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <nav aria-label="Visualização das vendas" className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-background p-1 text-sm">
              <Link
                href="/vendas?aba=resumo&vista=calendario" aria-current={vista === "calendario" ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-md px-4 text-center font-medium transition sm:min-h-9 ${
                  vista === "calendario" ? "bg-surface shadow-sm text-brand" : "text-ink-muted"
                }`}
              >
                Calendário
              </Link>
              <Link
                href="/vendas?aba=resumo&vista=kanban" aria-current={vista === "kanban" ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-md px-4 text-center font-medium transition sm:min-h-9 ${
                  vista === "kanban" ? "bg-surface shadow-sm text-brand" : "text-ink-muted"
                }`}
              >
                Kanban
              </Link>
              <Link href="/vendas?aba=resumo&vista=lista" aria-current={vista === "lista" ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-md px-3 py-2 text-center font-medium transition sm:min-h-9 ${vista === "lista" ? "bg-surface shadow-sm text-brand" : "text-ink-muted"}`}>Lista</Link>
            </nav>
            {vista === "calendario" && (
              <Link href="/calendario?categoria=venda" className="text-xs font-medium text-brand hover:underline">
                Abrir calendário completo →
              </Link>
            )}
          </div>

          {vista === "calendario" ? (
            <div className="overflow-x-auto"><div className="min-w-[640px]">
              <CalendarioGrid eventos={eventos} referencia={referencia} maxPorDia={2} /></div>
            </div>
          ) : vista === "lista" ? (
            <ListaFinanciamentos categoria="venda" rows={emAndamento} acompanhamento={acompanhamento} atrasos={Object.fromEntries(atrasosPorProcesso)} />
          ) : (
            <KanbanProcessos colunas={colunas} cards={cardsKanban} />
          )}
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <CabecalhoSecao icon={CircleDollarSign} titulo="Vendas em andamento" descricao="Etapa atual, responsável e prazo de cada venda." />
          {erroEtapas && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Não foi possível carregar as etapas e os prazos. Atualize a página para tentar novamente.</p>}
          <ListaFinanciamentos categoria="venda" rows={emAndamento} acompanhamento={acompanhamento} atrasos={Object.fromEntries(atrasosPorProcesso)} />
          {concluidos.length > 0 && (
            <details className="rounded-xl border border-border/60 bg-surface shadow-sm">
              <summary className="flex min-h-11 cursor-pointer items-center px-5 py-4 text-sm font-semibold text-ink-muted hover:text-ink">Concluídos e cancelados ({concluidos.length})</summary>
              <div className="border-t border-border p-3 sm:p-5">
                <ListaFinanciamentos categoria="venda" rows={concluidos} acompanhamento={{}} atrasos={{}} finalizados />
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
