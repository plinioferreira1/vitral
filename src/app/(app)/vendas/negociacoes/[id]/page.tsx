import { MOTIVOS_PERDA } from "@/lib/negociacoes/motivos";
import Link from "next/link";
import { lerFluxo, resumoFluxo, rotuloPagamento } from "@/lib/negociacoes/fluxo";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle, MessageCircle, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { NavegacaoContexto } from "@/components/navegacao-contexto";
import {
  CARD_CLASS,
  INPUT_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from "@/components/ui/styles";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import {
  descreverAcompanhamento,
  diasEntre,
  linkWhatsApp,
  pendenciasConversao,
} from "@/lib/negociacoes/regras";
import { evolucaoDoValor, lerEvento, type EventoLegivel } from "@/lib/negociacoes/historico";
import { formatarMoedaBR } from "@/lib/moeda";
import { formatarDataBR, formatarDataHoraBR, hojeISO } from "@/lib/data-br";
import { NAVEGACAO_VENDAS } from "@/lib/vendas/navegacao";
import {
  acessoNegociacoes,
  carregarNegociacoes,
  nomesComplementares,
  opcoesNegociacoes,
} from "../dados";
import { FormularioNegociacao } from "../formulario";
import { encerrarNegociacao } from "../actions";
import { RegistrarProximoPasso } from "../acompanhamento-rapido";
import { SituacaoNegociacao, TOM_ACOMPANHAMENTO } from "../situacao";

const dataBR = (d: string | null) => (d ? d.split("-").reverse().join("/") : "—");

function Info({ rotulo, children, className = "" }: { rotulo: string; children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted">{rotulo}</dt>
      <dd className="mt-1 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

const COR_EVENTO: Record<EventoLegivel["tipo"], string> = {
  cadastro: "border-brand",
  edicao: "border-border",
  valor: "border-amber-400",
  conversao: "border-emerald-500",
  perda: "border-rose-400",
  outro: "border-border",
};

export default async function NegociacaoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ editar?: string }>;
}) {
  const { id } = await params;
  const { editar } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const s = await acessoNegociacoes();
  const [consulta, opcoes, eventos] = await Promise.all([
    s.supabase.from("vendas_negociacoes").select("*").eq("id", id).eq("tenant_id", s.tenantId).maybeSingle(),
    opcoesNegociacoes(s.supabase, s.tenantId),
    s.supabase
      .from("vendas_negociacao_eventos")
      .select("id,acao,criado_em,dados,usuarios(nome)")
      .eq("negociacao_id", id)
      .eq("tenant_id", s.tenantId)
      .order("criado_em", { ascending: false }),
  ]);
  if (consulta.error || eventos.error)
    throw new Error("Não foi possível carregar esta negociação. Tente novamente.");
  const n = consulta.data;
  if (!n) notFound();
  const hoje = hojeISO();
  const editavel = n.situacao === "em_andamento" && s.podeEditar;

  // Nomes de quem aparece na negociação e nos retratos do histórico,
  // inclusive pessoas desativadas e corretores de cadastros anteriores.
  const retratos = (eventos.data ?? []).flatMap((e) => {
    const d = e.dados as { antes?: Record<string, unknown> | null; depois?: Record<string, unknown> | null } | null;
    return [d?.antes, d?.depois].filter((r): r is Record<string, unknown> => !!r && typeof r === "object");
  });
  const pessoas = [
    n,
    ...retratos.map((r) => ({
      responsavel_id: typeof r.responsavel_id === "string" ? r.responsavel_id : n.responsavel_id,
      corretor_id: typeof r.corretor_id === "string" ? r.corretor_id : null,
    })),
  ];
  const [{ responsaveis, corretores }, abertas] = await Promise.all([
    nomesComplementares(s.supabase, s.tenantId, pessoas, opcoes),
    editavel
      ? carregarNegociacoes(s.supabase, s.tenantId, true)
      : Promise.resolve([]),
  ]);
  const nomeResp = new Map(responsaveis.map((r) => [r.id, r.nome]));
  const nomeCorr = new Map(corretores.map((c) => [c.id, c.nome]));
  const nomes = (campo: string, pid: string) =>
    campo === "corretor_id" ? nomeCorr.get(pid) : nomeResp.get(pid);

  const acompanhamento = descreverAcompanhamento(n, hoje);
  const whatsapp = linkWhatsApp(n.telefone);
  const faltas = pendenciasConversao(n, opcoes.modelos.length > 0);
  const fluxo = lerFluxo(n.fluxo_pagamento);
  const resumo = resumoFluxo(fluxo, Math.round(n.valor * 100));
  const historico = (eventos.data ?? []).map((e) => ({ ...e, legivel: lerEvento(e.acao, e.dados, nomes) }));
  const evolucao = evolucaoDoValor(eventos.data ?? []);
  const diasAberta = diasEntre(n.data_abertura, n.encerrada_em ? n.encerrada_em.slice(0, 10) : hoje);

  return (
    <div className="w-full min-w-0 space-y-4">
      <Link href="/vendas/negociacoes" className="inline-flex min-h-11 items-center text-sm text-brand hover:underline">
        ← Negociações de venda
      </Link>
      <CabecalhoPagina destaque
        titulo={
          <span className="inline-flex flex-wrap items-center gap-3">
            {n.cliente_nome} <SituacaoNegociacao situacao={n.situacao} />
          </span>
        }
        descricao={n.imovel_endereco}
        acao={
          editavel ? (
            <Link href={`/vendas/negociacoes/${n.id}?editar=1#editar`} className={SECONDARY_BUTTON_CLASS}>
              Editar dados
            </Link>
          ) : n.processo_id ? (
            <Link href={`/processos/${n.processo_id}`} className={PRIMARY_BUTTON_CLASS}>
              Abrir processo de venda →
            </Link>
          ) : undefined
        }
      />
      <NavegacaoContexto nome="Vendas" links={NAVEGACAO_VENDAS} />

      <section className={`${CARD_CLASS} v08-card v08-marca min-w-0`} aria-labelledby="titulo-resumo-negociacao">
        <header className="v08-form-heading rounded-t-lg px-4 py-3"><h2 id="titulo-resumo-negociacao" className="text-sm font-semibold">Resumo da negociação</h2></header>
        <dl className="grid min-w-0 gap-x-6 gap-y-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          <Info rotulo="Valor da proposta">
            <span className="text-lg font-semibold tabular-nums">
              {n.valor > 0 ? formatarMoedaBR(n.valor) : "A definir"}
            </span>
          </Info>
          <Info rotulo="Corretor">
            {n.corretor_id ? (nomeCorr.get(n.corretor_id) ?? "Cadastro anterior") : <span className="text-ink-muted">A definir</span>}
          </Info>
          <Info rotulo="Responsável pelo acompanhamento">
            {nomeResp.get(n.responsavel_id) ?? "Responsável indisponível"}
          </Info>
          <Info rotulo="Próximo contato">
            <span className={TOM_ACOMPANHAMENTO[acompanhamento.tom]}>{acompanhamento.texto}</span>
            {n.situacao === "em_andamento" && (
              <span className="block text-ink-muted">{n.proxima_acao || "Próxima ação a definir"}</span>
            )}
          </Info>
          <Info rotulo="Telefone">
            {n.telefone ? (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{n.telefone}</span>
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 font-medium text-emerald-700 hover:underline">
                    <MessageCircle size={14} aria-hidden /> WhatsApp
                  </a>
                )}
                <a href={`tel:${n.telefone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-8 items-center gap-1 font-medium text-brand hover:underline">
                  <Phone size={14} aria-hidden /> Ligar
                </a>
              </span>
            ) : (
              <span className="text-ink-muted">Não informado</span>
            )}
          </Info>
          <Info rotulo="Vendedor">{n.vendedor_nome || <span className="text-ink-muted">Não informado</span>}</Info>
          <Info rotulo="Código SAN">{n.codigo_san || <span className="text-ink-muted">Não informado</span>}</Info>
          <Info rotulo="Abertura">
            {dataBR(n.data_abertura)}{" "}
            <span className="text-ink-muted">
              · {diasAberta} {diasAberta === 1 ? "dia" : "dias"} {n.situacao === "em_andamento" ? "em negociação" : "até o encerramento"}
            </span>
          </Info>
          {n.previsao_fechamento && <Info rotulo="Previsão de fechamento">{dataBR(n.previsao_fechamento)}</Info>}
          {n.encerrada_em && <Info rotulo="Encerramento">{formatarDataHoraBR(n.encerrada_em)}</Info>}
          {n.motivo_perda && (
            <Info rotulo="Motivo da perda" className="sm:col-span-2">
              <span className="text-rose-800">{n.motivo_perda}</span>
            </Info>
          )}
          {n.observacoes && (
            <Info rotulo="Observações" className="sm:col-span-2 lg:col-span-4">
              <span className="whitespace-pre-wrap">{n.observacoes}</span>
            </Info>
          )}
        </dl>
      </section>

      <div className={`grid min-w-0 items-start gap-4 ${editavel ? "xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" : ""}`}>
      <section className={`${CARD_CLASS} v08-card v08-verde min-w-0`} aria-labelledby="titulo-fluxo">
        <div className="v08-form-heading flex flex-wrap items-baseline justify-between gap-2 rounded-t-lg px-4 py-3">
          <h2 id="titulo-fluxo" className="font-semibold">Fluxo de pagamento</h2>
          {editavel && (
            <Link href={`/vendas/negociacoes/${n.id}?editar=1#editar`} className="text-sm font-medium text-brand hover:underline">
              {fluxo.length ? "Alterar" : "Informar fluxo"}
            </Link>
          )}
        </div>
        <div className="min-w-0 space-y-3 p-4 sm:p-5">
        {fluxo.length ? (
          <>
            <ul className="divide-y divide-border/70 rounded-xl border border-border/70">
              {fluxo.map((i, k) => (
                <li key={k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="font-medium text-ink">{rotuloPagamento(i.tipo)}</span>
                    {(i.banco || i.observacao) && (
                      <span className="text-ink-muted"> · {[i.banco, i.observacao].filter(Boolean).join(" · ")}</span>
                    )}
                    {i.data && <span className="block text-xs text-ink-muted">Previsto para {dataBR(i.data)}</span>}
                  </span>
                  <span className="font-semibold tabular-nums">{formatarMoedaBR(i.valor_centavos / 100)}</span>
                </li>
              ))}
            </ul>
            <p className={`text-sm ${resumo.diferenca === 0 ? "text-emerald-800" : "text-amber-900"}`}>
              Soma: <strong className="tabular-nums">{formatarMoedaBR(resumo.total / 100)}</strong>
              {n.valor > 0 &&
                (resumo.diferenca === 0
                  ? " · confere com o valor da proposta."
                  : resumo.diferenca > 0
                    ? ` · faltam ${formatarMoedaBR(resumo.diferenca / 100)} para o valor da proposta.`
                    : ` · passa ${formatarMoedaBR(-resumo.diferenca / 100)} do valor da proposta.`)}
            </p>
          </>
        ) : (
          <p className="text-sm text-ink-muted">Ainda não informado. Registre entrada, financiamento, FGTS e demais formas para poder filtrar as negociações pelo pagamento.</p>
        )}
        </div>
      </section>

      {editavel && (
        <section className={`${CARD_CLASS} v08-card v08-ouro min-w-0`} aria-labelledby="titulo-proximo-passo">
          <div className="v08-form-heading rounded-t-lg px-4 py-3">
            <h2 id="titulo-proximo-passo" className="font-semibold">Registrar próximo passo</h2>
            <p className="text-sm text-ink-muted">
              Depois de cada contato, anote o que fazer e quando — sem abrir o cadastro inteiro.
            </p>
          </div>
          <div className="v08-form p-4 sm:p-5"><RegistrarProximoPasso n={n} /></div>
        </section>
      )}
      </div>

      {editavel && (
        <details id="editar" open={editar === "1"} className="group scroll-mt-6">
          <summary className={`${CARD_CLASS} v08-card v08-azul v08-form-heading flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 font-semibold marker:hidden group-open:rounded-b-none`}>
            <span>Editar dados da negociação</span>
            <span className="text-sm font-normal text-ink-muted group-open:hidden">Cliente, valor, corretor, datas…</span>
          </summary>
          <div className="mt-3">
            <FormularioNegociacao
              id={n.id}
              negociacao={n}
              responsaveis={opcoes.responsaveis}
              corretores={opcoes.corretores}
              usuarioId={s.user.id}
              abertas={abertas}
              cancelarHref={`/vendas/negociacoes/${n.id}`}
            />
          </div>
        </details>
      )}

      {editavel && (
        <section className="grid gap-4 lg:grid-cols-2" aria-label="Encerrar negociação">
          <form action={encerrarNegociacao} className={`${CARD_CLASS} v08-card v08-verde v08-form min-w-0 space-y-4 p-4 sm:p-5`}>
            <div>
              <h2 className="font-semibold">Fechar venda e criar processo</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Cliente, vendedor, imóvel, valor, corretor e responsável são levados ao processo de venda, com as etapas do modelo escolhido.
              </p>
            </div>
            <ul className="space-y-1.5 text-sm" aria-label="Itens necessários para fechar">
              {[
                { ok: !!n.vendedor_nome.trim(), texto: "Vendedor informado" },
                { ok: n.valor > 0, texto: "Valor da venda maior que zero" },
                { ok: opcoes.modelos.length > 0, texto: "Modelo ativo de Vendas cadastrado" },
              ].map((item) => (
                <li key={item.texto} className={`flex items-center gap-2 ${item.ok ? "text-emerald-800" : "text-amber-900"}`}>
                  {item.ok ? <CheckCircle2 size={16} aria-hidden /> : <Circle size={16} aria-hidden />}
                  {item.texto}
                  <span className="sr-only">{item.ok ? "(pronto)" : "(pendente)"}</span>
                </li>
              ))}
            </ul>
            {faltas.length > 0 && (
              <p className="text-sm text-amber-900">
                {faltas.some((f) => !f.startsWith("Cadastrar")) ? (
                  <>
                    Complete em{" "}
                    <Link href={`/vendas/negociacoes/${n.id}?editar=1#editar`} className="font-medium underline">
                      Editar dados
                    </Link>{" "}
                    e salve antes de fechar.
                  </>
                ) : (
                  "Cadastre um modelo ativo de Vendas em Configurações para converter."
                )}
              </p>
            )}
            <input type="hidden" name="id" value={n.id} />
            <input type="hidden" name="versao" value={n.atualizado_em} />
            <input type="hidden" name="situacao" value="convertida" />
            <div>
              <label htmlFor="modelo_id" className="mb-1.5 block text-sm font-medium">
                Modelo de venda *
              </label>
              <select
                id="modelo_id"
                name="modelo_id"
                required
                className={INPUT_CLASS}
                defaultValue={opcoes.modelos.length === 1 ? opcoes.modelos[0].id : ""}
              >
                <option value="">Selecione o modelo</option>
                {opcoes.modelos.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </div>
            <BotaoComConfirmacao
              mensagem={`Fechar a venda de ${n.cliente_nome} e criar o processo? Esta ação encerra a negociação.`}
              disabled={faltas.length > 0}
              className={PRIMARY_BUTTON_CLASS}
              textoEnviando="Criando processo…"
            >
              Fechar venda e criar processo
            </BotaoComConfirmacao>
          </form>
          <form action={encerrarNegociacao} className={`${CARD_CLASS} v08-card v08-rosa v08-form min-w-0 space-y-4 p-4 sm:p-5`}>
            <div>
              <h2 className="font-semibold">Registrar perda</h2>
              <p className="mt-1 text-sm text-ink-muted">
                A negociação sai das oportunidades em andamento e continua no histórico e nos resultados do mês.
              </p>
            </div>
            <input type="hidden" name="id" value={n.id} />
            <input type="hidden" name="versao" value={n.atualizado_em} />
            <input type="hidden" name="situacao" value="perdida" />
            <div>
              <label htmlFor="motivo" className="mb-1.5 block text-sm font-medium">
                Motivo da perda *
              </label>
              <select id="motivo" name="motivo" required defaultValue="" className={INPUT_CLASS}>
                <option value="" disabled>Escolha o motivo</option>
                {MOTIVOS_PERDA.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="motivo_detalhe" className="mb-1.5 block text-sm font-medium">
                Detalhes <span className="font-normal text-ink-muted">(obrigatório em “Outro”)</span>
              </label>
              <textarea
                id="motivo_detalhe"
                name="motivo_detalhe"
                rows={2}
                maxLength={500}
                className={INPUT_CLASS}
                placeholder="Ex.: banco recusou por renda; comprou na planta em outro bairro"
              />
            </div>
            <BotaoComConfirmacao
              mensagem="Marcar esta negociação como perdida? Ela será encerrada."
              className={`${SECONDARY_BUTTON_CLASS} text-rose-800`}
              textoEnviando="Registrando…"
            >
              Marcar como perdida
            </BotaoComConfirmacao>
          </form>
        </section>
      )}

      <section className={`${CARD_CLASS} v08-card v08-azul min-w-0`} aria-labelledby="titulo-historico">
        <header className="v08-form-heading rounded-t-lg px-4 py-3"><h2 id="titulo-historico" className="text-sm font-semibold">Histórico da negociação</h2></header>
        <div className="space-y-4 p-4 sm:p-5">
        {evolucao.length > 1 && (
          <div>
            <p className="text-sm font-medium">Evolução do valor (propostas e contrapropostas)</p>
            <ol className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" aria-label="Evolução do valor">
              {evolucao.map((p, i) => (
                <li key={p.em} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden className="text-ink-muted">→</span>}
                  <span className="rounded-lg bg-background px-2 py-1 tabular-nums">
                    {formatarMoedaBR(p.valor)}{" "}
                    <span className="text-xs text-ink-muted">({formatarDataBR(p.em)})</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {historico.length ? (
          <ol className="space-y-4">
            {historico.map((e) => (
              <li key={e.id} className={`border-l-2 pl-3 text-sm ${COR_EVENTO[e.legivel.tipo]}`}>
                <p className="font-medium">{e.legivel.titulo}</p>
                <p className="text-xs text-ink-muted">
                  {formatarDataHoraBR(e.criado_em)} · {e.usuarios?.nome ?? "Usuário indisponível"}
                </p>
                {e.legivel.resumo && <p className="mt-1 break-words">{e.legivel.resumo}</p>}
                {e.legivel.mudancas.length > 0 && (
                  <ul className="mt-1.5 space-y-1">
                    {e.legivel.mudancas.map((m) => (
                      <li key={m.campo} className="break-words">
                        <span className="text-ink-muted">{m.rotulo}:</span>{" "}
                        <span className="text-ink-muted line-through decoration-ink-muted/50">{m.antes}</span>{" "}
                        <span aria-hidden>→</span>
                        <span className="sr-only">passou para</span> <span className="font-medium">{m.depois}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-ink-muted">Nenhum registro no histórico.</p>
        )}
        </div>
      </section>
    </div>
  );
}
