import { categoriaMotivo } from "@/lib/negociacoes/motivos";
import Link from "next/link";
import { TIPOS_PAGAMENTO, filtrarPorPagamento, filtroPagamento } from "@/lib/negociacoes/fluxo";
import { LinkAjuda } from "@/components/link-ajuda";
import { randomUUID } from "node:crypto";
import { Download, Plus, Search } from "lucide-react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { NavegacaoContexto } from "@/components/navegacao-contexto";
import {
  CARD_CLASS,
  INPUT_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from "@/components/ui/styles";
import { hojeISO } from "@/lib/data-br";
import { formatarMoedaBR } from "@/lib/moeda";
import { NAVEGACAO_VENDAS } from "@/lib/vendas/navegacao";
import {
  filtroNegociacoes,
  filtrarNegociacoes,
  filtroAcompanhamento,
  filtrarAcompanhamento,
  classificarAcompanhamento,
  mesValido,
  metricasNegociacoes,
  ordemNegociacoes,
  ordenarNegociacoes,
  pesquisarNegociacoes,
  ORDEM_LABEL,
  type FiltroNegociacoes,
} from "@/lib/negociacoes/regras";
import {
  acessoNegociacoes,
  carregarNegociacoes,
  nomesComplementares,
  opcoesNegociacoes,
} from "./dados";
import { FormularioNegociacao } from "./formulario";
import { CartoesNegociacoes, TabelaNegociacoes } from "./lista";

const FILTRO_LABEL: Record<FiltroNegociacoes, string> = {
  em_andamento: "Em andamento",
  novas: "Novas no mês",
  convertida: "Convertidas no mês",
  perdida: "Perdidas no mês",
  todas: "Todo o histórico",
};

export default async function NegociacoesPage({
  searchParams,
}: {
  searchParams: Promise<{
    mes?: string;
    responsavel?: string;
    corretor?: string;
    pagamento?: string;
    situacao?: string;
    acompanhamento?: string;
    ordem?: string;
    q?: string;
    nova?: string;
  }>;
}) {
  const s = await acessoNegociacoes();
  const params = await searchParams;
  const hoje = hojeISO();
  const mes = mesValido(params.mes, hoje.slice(0, 7));
  const filtro = filtroNegociacoes(params.situacao);
  const atencao = filtroAcompanhamento(params.acompanhamento);
  const ordem = ordemNegociacoes(params.ordem);
  const q = String(params.q ?? "").slice(0, 120);
  const [todas, opcoes] = await Promise.all([
    carregarNegociacoes(s.supabase, s.tenantId),
    opcoesNegociacoes(s.supabase, s.tenantId),
  ]);
  // Responsáveis desativados e corretores de cadastros anteriores continuam
  // identificados no histórico e nos filtros.
  const { responsaveis, corretores } = await nomesComplementares(
    s.supabase,
    s.tenantId,
    todas,
    opcoes,
  );
  const nomeResponsavel = new Map(responsaveis.map((r) => [r.id, r.nome]));
  const nomeCorretor = new Map(corretores.map((c) => [c.id, c.nome]));
  const responsavel = nomeResponsavel.has(params.responsavel ?? "")
    ? (params.responsavel as string)
    : "";
  const corretor = nomeCorretor.has(params.corretor ?? "")
    ? (params.corretor as string)
    : "";
  const pagamento = filtroPagamento(params.pagamento);
  const base = filtrarPorPagamento(
    todas.filter(
      (n) =>
        (!responsavel || n.responsavel_id === responsavel) &&
        (!corretor || n.corretor_id === corretor),
    ),
    pagamento,
  );
  const m = metricasNegociacoes(base, mes);
  const abertos = base.filter((n) => n.situacao === "em_andamento");
  const contar = (tipo: "vencidas" | "hoje" | "sem_data") =>
    abertos.filter((n) => classificarAcompanhamento(n, hoje) === tipo).length;
  const pendencias = {
    vencidas: contar("vencidas"),
    hoje: contar("hoje"),
    sem_data: contar("sem_data"),
  };
  const lista = ordenarNegociacoes(
    pesquisarNegociacoes(
      filtrarAcompanhamento(
        filtrarNegociacoes(base, atencao === "todos" ? filtro : "em_andamento", mes),
        atencao,
        hoje,
      ),
      q,
      {
        responsavel: (id) => nomeResponsavel.get(id),
        corretor: (id) => nomeCorretor.get(id),
      },
    ),
    ordem,
  );
  const filtrosAtivos = Boolean(q || responsavel || corretor || pagamento !== "todos" || atencao !== "todos" || filtro !== "em_andamento");
  const href = (mudar: Record<string, string>) =>
    `/vendas/negociacoes?${new URLSearchParams({
      mes,
      responsavel,
      corretor,
      pagamento,
      situacao: filtro,
      acompanhamento: "todos",
      ordem,
      q,
      ...mudar,
    })}`;
  const motivos = new Map<string, number>();
  for (const n of filtrarNegociacoes(base, "perdida", mes)) {
    const motivo = categoriaMotivo(n.motivo_perda);
    motivos.set(motivo, (motivos.get(motivo) ?? 0) + 1);
  }
  const titulo =
    atencao === "vencidas"
      ? "Contatos atrasados"
      : atencao === "hoje"
        ? "Contatos de hoje"
        : atencao === "sem_data"
          ? "Negociações sem próximo contato"
          : filtro === "todas"
            ? "Todas as negociações"
            : FILTRO_LABEL[filtro];
  const nomeMes = new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="w-full min-w-0 space-y-4">
      <CabecalhoPagina destaque
        titulo="Negociações de venda"
        descricao="Acompanhe cada proposta até o fechamento. Comece pelos contatos atrasados e de hoje."
        acao={
          <>
            <LinkAjuda slug="como-usar-negociacoes" />
            <Link
              href="/vendas/negociacoes/exportar"
              className={SECONDARY_BUTTON_CLASS}
              title="Baixar histórico completo das negociações"
            >
              <Download size={16} aria-hidden /> Exportar CSV
            </Link>
            {s.podeEditar && (
              <Link href={href({ nova: "1" }) + "#cadastro"} className={PRIMARY_BUTTON_CLASS}>
                <Plus size={16} aria-hidden /> Nova negociação
              </Link>
            )}
          </>
        }
      />
      <NavegacaoContexto nome="Vendas" links={NAVEGACAO_VENDAS} />

      {params.nova === "1" && s.podeEditar && (
        <section id="cadastro" className="scroll-mt-6 space-y-3" aria-labelledby="titulo-cadastro">
          <h2 id="titulo-cadastro" className="text-lg font-semibold">
            Nova negociação
          </h2>
          <FormularioNegociacao
            id={randomUUID()}
            responsaveis={opcoes.responsaveis}
            corretores={opcoes.corretores}
            usuarioId={s.user.id}
            abertas={todas.filter((n) => n.situacao === "em_andamento")}
            cancelarHref={href({})}
          />
        </section>
      )}

      <section aria-labelledby="titulo-atencao" className="space-y-3">
        <h2 id="titulo-atencao" className="font-semibold text-ink">
          Precisam de atenção
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              { chave: "vencidas", titulo: "Contatos atrasados", numero: pendencias.vencidas, cor: "border-rose-300 bg-rose-50/70 text-rose-900" },
              { chave: "hoje", titulo: "Contatos de hoje", numero: pendencias.hoje, cor: "border-amber-300 bg-amber-50/70 text-amber-900" },
              { chave: "sem_data", titulo: "Sem próximo contato", numero: pendencias.sem_data, cor: "border-border bg-surface text-ink" },
            ] as const
          ).map((item) => (
            <Link
              key={item.chave}
              href={atencao === item.chave ? href({}) : href({ situacao: "em_andamento", acompanhamento: item.chave })}
              aria-current={atencao === item.chave ? "true" : undefined}
              className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${item.cor} ${atencao === item.chave ? "ring-2 ring-current/30" : ""}`}
            >
              <span>
                <span className="block text-sm font-medium">{item.titulo}</span>
                <span className="mt-0.5 block text-xs opacity-80">
                  {atencao === item.chave ? "Mostrando · clique para limpar" : "Ver negociações"}
                </span>
              </span>
              <span className="text-3xl font-bold tabular-nums">{item.numero}</span>
            </Link>
          ))}
        </div>
      </section>

      <form
        className={`${CARD_CLASS} v08-card v08-marca grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,2fr)_repeat(5,minmax(0,1fr))_auto]`}
        role="search"
        aria-label="Pesquisar e filtrar negociações"
      >
        <div className="min-w-0 sm:col-span-2 lg:col-span-1">
          <label htmlFor="q" className="mb-1.5 block text-sm font-medium">
            Pesquisar
          </label>
          <div className="relative">
            <Search size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Cliente, imóvel, SAN, telefone…"
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
        </div>
        <div className="min-w-0">
          <label htmlFor="situacao" className="mb-1.5 block text-sm font-medium">
            Situação
          </label>
          <select id="situacao" name="situacao" defaultValue={filtro} className={INPUT_CLASS}>
            {(Object.keys(FILTRO_LABEL) as FiltroNegociacoes[]).map((f) => (
              <option key={f} value={f}>
                {FILTRO_LABEL[f]}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="responsavel" className="mb-1.5 block text-sm font-medium">
            Responsável
          </label>
          <select id="responsavel" name="responsavel" defaultValue={responsavel} className={INPUT_CLASS}>
            <option value="">Todos</option>
            {responsaveis.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="corretor" className="mb-1.5 block text-sm font-medium">
            Corretor
          </label>
          <select id="corretor" name="corretor" defaultValue={corretor} className={INPUT_CLASS}>
            <option value="">Todos</option>
            {corretores.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="pagamento" className="mb-1.5 block text-sm font-medium">
            Pagamento
          </label>
          <select id="pagamento" name="pagamento" defaultValue={pagamento} className={INPUT_CLASS}>
            <option value="todos">Todas as formas</option>
            {TIPOS_PAGAMENTO.map((t) => (
              <option key={t.tipo} value={t.tipo}>
                Com {t.rotulo.toLocaleLowerCase("pt-BR")}
              </option>
            ))}
            <option value="sem_fluxo">Sem fluxo informado</option>
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="ordem" className="mb-1.5 block text-sm font-medium">
            Ordenar por
          </label>
          <select id="ordem" name="ordem" defaultValue={ordem} className={INPUT_CLASS}>
            {(Object.keys(ORDEM_LABEL) as (keyof typeof ORDEM_LABEL)[]).map((o) => (
              <option key={o} value={o}>
                {ORDEM_LABEL[o]}
              </option>
            ))}
          </select>
        </div>
        <input type="hidden" name="mes" value={mes} />
        <input type="hidden" name="acompanhamento" value={atencao} />
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
          <button className={`${PRIMARY_BUTTON_CLASS} flex-1 lg:flex-none`}>Filtrar</button>
          {filtrosAtivos && (
            <Link href={`/vendas/negociacoes?mes=${mes}`} className={`${SECONDARY_BUTTON_CLASS} flex-1 lg:flex-none`}>
              Limpar
            </Link>
          )}
        </div>
      </form>

      <section className="space-y-3" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista" className="text-lg font-semibold">
          {titulo} <span className="font-normal text-ink-muted">({lista.length})</span>
        </h2>
        {lista.length ? (
          <>
            <TabelaNegociacoes
              lista={lista}
              hoje={hoje}
              podeEditar={s.podeEditar}
              nomeResponsavel={nomeResponsavel}
              nomeCorretor={nomeCorretor}
            />
            <CartoesNegociacoes
              lista={lista}
              hoje={hoje}
              podeEditar={s.podeEditar}
              nomeResponsavel={nomeResponsavel}
              nomeCorretor={nomeCorretor}
            />
          </>
        ) : (
          <div className={`${CARD_CLASS} space-y-3 p-6 text-sm text-ink-muted`}>
            <p>
              {q
                ? `Nenhuma negociação encontrada para “${q}”.`
                : atencao !== "todos"
                  ? "Nada pendente aqui. Bom trabalho!"
                  : "Nenhuma negociação para este filtro."}
            </p>
            <div className="flex flex-wrap gap-2">
              {filtrosAtivos && (
                <Link href={`/vendas/negociacoes?mes=${mes}`} className={SECONDARY_BUTTON_CLASS}>
                  Limpar filtros
                </Link>
              )}
              {s.podeEditar && (
                <Link href={href({ nova: "1" }) + "#cadastro"} className={PRIMARY_BUTTON_CLASS}>
                  Cadastrar negociação
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="titulo-resultados" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="titulo-resultados" className="font-semibold text-ink">
              Resultados de {nomeMes}
            </h2>
            <p className="text-sm text-ink-muted">
              Convertidas e perdidas contam pela data do encerramento. Valores de venda, sem comissões.
              {responsavel || corretor || pagamento !== "todos" ? " Considera os filtros de responsável, corretor e pagamento." : ""}
            </p>
          </div>
          <form className="flex items-end gap-2">
            <input type="hidden" name="responsavel" value={responsavel} />
            <input type="hidden" name="corretor" value={corretor} />
            <input type="hidden" name="pagamento" value={pagamento} />
            <input type="hidden" name="situacao" value={filtro} />
            <input type="hidden" name="ordem" value={ordem} />
            <input type="hidden" name="q" value={q} />
            <div>
              <label htmlFor="mes" className="mb-1.5 block text-sm font-medium">
                Mês
              </label>
              <input id="mes" name="mes" type="month" min="2000-01" max="2100-12" defaultValue={mes} className={INPUT_CLASS} />
            </div>
            <button className={SECONDARY_BUTTON_CLASS}>Ver mês</button>
          </form>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            { titulo: "Em andamento agora", valor: m.abertas, detalhe: formatarMoedaBR(m.valorAberto), filtro: "em_andamento" },
            { titulo: "Novas no mês", valor: m.novas, detalhe: "Pela data de abertura", filtro: "novas" },
            { titulo: "Convertidas no mês", valor: m.convertidas, detalhe: formatarMoedaBR(m.valorConvertido), filtro: "convertida" },
            { titulo: "Perdidas no mês", valor: m.perdidas, detalhe: formatarMoedaBR(m.valorPerdido), filtro: "perdida" },
          ].map((c) => (
            <Link
              key={c.filtro}
              href={href({ situacao: c.filtro })}
              aria-current={filtro === c.filtro && atencao === "todos" ? "true" : undefined}
              className={`${CARD_CLASS} v08-card v08-marca p-4 hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${filtro === c.filtro && atencao === "todos" ? "ring-1 ring-brand/30" : ""}`}
            >
              <p className="text-sm text-ink-muted">{c.titulo}</p>
              <p className="my-1.5 text-2xl font-bold tabular-nums text-ink">{c.valor}</p>
              <p className="text-sm text-ink-muted">{c.detalhe}</p>
            </Link>
          ))}
          <div className={`${CARD_CLASS} p-4`}>
            <p className="text-sm text-ink-muted">Taxa de conversão</p>
            <p className="my-1.5 text-2xl font-bold text-brand">
              {m.taxa === null ? "—" : `${m.taxa.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
            </p>
            <p className="text-xs leading-5 text-ink-muted">
              {m.taxa === null ? "Sem encerramentos no mês." : "Convertidas ÷ (convertidas + perdidas)."}
            </p>
          </div>
        </div>
        {motivos.size > 0 && (
          <div className={`${CARD_CLASS} p-5`}>
            <h3 className="font-semibold">Motivos de perda no mês</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {[...motivos]
                .sort((a, b) => b[1] - a[1])
                .map(([motivo, qtd]) => (
                  <li key={motivo} className="flex justify-between gap-4">
                    <span className="break-words">{motivo}</span>
                    <strong>{qtd}</strong>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
