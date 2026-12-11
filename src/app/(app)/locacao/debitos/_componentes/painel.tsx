import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Mail,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { BotaoEnviar } from "@/components/botao-enviar";
import { SelecionarTodos } from "@/components/selecionar-todos";
import {
  CARD_CLASS,
  INPUT_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from "@/components/ui/styles";
import { ultimoDiaUtilFinanceiro } from "@/lib/calendario-financeiro";
import type { PermissoesDebitos } from "@/lib/debitos/permissoes";
import {
  acaoNecessaria,
  rotuloCompetencia,
  competenciaComIptu,
  type FiltrosPainel,
  type StatusVerificacao,
} from "@/lib/debitos/regras";
import { acaoEmLote } from "../actions";
import type { DadosPainel } from "../dados";
import { ROTULO, SeloStatus, dataBR, moeda, hrefPainel } from "./ui";

type Linha = DadosPainel["linhas"][number];

const TOM_ACAO = {
  ok: "text-emerald-700",
  pendente: "text-amber-800",
  debito: "font-semibold text-rose-700",
} as const;

function estadosDaLinha(linha: Linha): StatusVerificacao[] {
  return [linha.condominio?.status, linha.iptu?.status].filter(
    Boolean,
  ) as StatusVerificacao[];
}

function prioridade(linha: Linha): number {
  const estados = estadosDaLinha(linha);
  if (linha.fila.confirmado) return 0;
  if (linha.fila.recuperar.length) return 1;
  if (estados.includes("pendente")) return 1;
  if (estados.includes("aguardando_administradora")) return 2;
  return 3;
}

function proximaAcao(linha: Linha) {
  if (linha.fila.origem.some(p => p.situacao === "sacra_a_pagar")) {
    return { texto: "Pagar pela Sacra e registrar comprovante", tom: "debito" } as const;
  }
  if (linha.fila.origem.some(p => p.situacao === "guia_enviada")) {
    return { texto: "Guia enviada · conferir se houve pagamento", tom: "debito" } as const;
  }
  if (linha.fila.confirmado) {
    return { texto: linha.fila.faltaValor ? "Confirmar valor e referência do débito" : "Conferir débito e preparar guia", tom: "debito" } as const;
  }
  if (linha.fila.recuperar.some(p => p.situacao === "sacra_paga")) return { texto: "Registrar lançamento no boleto", tom: "pendente" } as const;
  if (linha.fila.recuperar.length) return { texto: "Acompanhar recebimento", tom: "pendente" } as const;
  if (linha.fila.emDia) return { texto: "Em dia", tom: "ok" } as const;
  const atual = acaoNecessaria(linha);
  return atual.tom === "pendente" ? atual : { texto: "Conferir encargos aplicáveis", tom: "pendente" } as const;
}

function SituacaoEncargo({ linha, tipo, semParcela = false }: { linha: Linha; tipo: "condominio" | "iptu_tlp"; semParcela?: boolean }) {
  if (linha.fila.tiposConfirmados.includes(tipo)) return <SeloStatus status="com_debitos" />;
  if (linha.fila.recuperar.some(p => p.tipo === tipo)) return <span className="text-xs font-medium text-brand">A recuperar</span>;
  if (semParcela) return <span className="text-xs text-ink-muted">Sem parcela prevista</span>;
  const status = tipo === "condominio" ? linha.condominio?.status : linha.iptu?.status;
  return <SeloStatus status={status === "com_debitos" ? "sem_debitos" : status} />;
}

function Saldo({ linha, disponivel }: { linha: Linha; disponivel: boolean }) {
  const fila = linha.fila;
  const referencias = [...new Set([...fila.origem, ...fila.recuperar].map(p => [p.referencia || rotuloCompetencia(p.competencia), p.parcela && "Parcela " + p.parcela].filter(Boolean).join(" · ")))];
  return (
    <div className="space-y-0.5 text-xs text-ink-muted">
      {disponivel && fila.confirmado && <p className="font-semibold text-rose-700">{fila.valorOrigem ? moeda(fila.valorOrigem) : fila.faltaValor ? "Valor a apurar" : moeda(0)}{fila.valorOrigem > 0 && fila.faltaValor ? " + valores a apurar" : ""}</p>}
      {disponivel && fila.recuperar.length > 0 && <p className="font-medium text-brand">A recuperar: {moeda(fila.valorRecuperar)}</p>}
      {!disponivel && <p>Saldo indisponível</p>}
      {referencias.length > 0 && <p title={referencias.join(", ")}>{referencias.slice(0, 2).join(", ")}{referencias.length > 2 && " +" + (referencias.length - 2)}</p>}
      <p>Última: {fila.ultima ? dataBR(fila.ultima.slice(0, 10)) : "sem conferência"}</p>
    </div>
  );
}

function Indicador({
  rotulo,
  valor,
  detalhe,
  href,
  tom,
  ativo,
}: {
  rotulo: string;
  valor: number;
  detalhe: string;
  href: string;
  tom: "alerta" | "espera" | "debito" | "ok";
  ativo: boolean;
}) {
  const estilo = {
    alerta: "bg-amber-50/70 text-amber-900 ring-amber-200",
    ok: "bg-emerald-50 text-emerald-900 ring-emerald-200",
    espera: "bg-sky-50/70 text-sky-900 ring-sky-200",
    debito: "bg-rose-50/70 text-rose-900 ring-rose-200",
  }[tom];
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={ativo ? "page" : undefined}
      className={`rounded-lg px-3 py-2.5 ring-1 ring-inset transition hover:shadow-sm aria-[current=page]:outline-2 aria-[current=page]:outline-brand ${estilo}`}
    >
      <p className="text-xs font-semibold">{rotulo}</p>
      <p className="num mt-1 text-2xl font-bold">{valor}</p>
      <p className="mt-1 text-xs opacity-75">{detalhe}</p>
    </Link>
  );
}

function AcoesRapidas({
  linha,
  competencia,
  hrefDetalhe,
}: {
  linha: Linha;
  competencia: string;
  hrefDetalhe: string;
}) {
  const estados = estadosDaLinha(linha);
  const temPendente = estados.some(
    (status) => status === "pendente" || status === "aguardando_administradora",
  );
  const temDebito = linha.fila.confirmado;
  const podePedirPosicao =
    linha.condominio?.status === "pendente" &&
    linha.metodo === "email" &&
    !!linha.administradoraId &&
    !linha.verificacaoCondominio?.solicitacao_id;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {temPendente && !temDebito && (
        <form action={acaoEmLote}>
          <input type="hidden" name="competencia" value={competencia} />
          <input type="hidden" name="contratos" value={linha.contratoId} />
          <input type="hidden" name="acao" value="ambos_sem_debito" />
          <BotaoEnviar
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            textoEnviando="Salvando…"
          >
            <Check size={14} aria-hidden="true" />
            Tudo certo
          </BotaoEnviar>
        </form>
      )}
      {podePedirPosicao && (
        <form action={acaoEmLote}>
          <input type="hidden" name="competencia" value={competencia} />
          <input type="hidden" name="contratos" value={linha.contratoId} />
          <input type="hidden" name="acao" value="enviar_solicitacao" />
          <BotaoEnviar
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-background"
            textoEnviando="Enviando…"
          >
            <Mail size={14} aria-hidden="true" />
            Pedir posição
          </BotaoEnviar>
        </form>
      )}
      <Link
        href={hrefDetalhe}
        scroll={false}
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-brand hover:bg-brand-soft"
      >
        {temDebito ? "Ver débito" : "Abrir conferência"}
        <AlertTriangle size={14} aria-hidden="true" />
      </Link>
    </div>
  );
}

export function Painel({
  dados,
  linhas,
  competencia,
  params,
  filtros,
  perms,
}: {
  dados: DadosPainel;
  linhas: Linha[];
  competencia: string;
  params: Record<string, string | undefined>;
  filtros: FiltrosPainel;
  perms: PermissoesDebitos;
}) {
  const ativos = dados.linhas.filter(linha => linha.contrato.ativo);
  const conferidos = ativos.filter(linha => !linha.fila.pendente).length;
  const ultima = dados.linhas.map(linha => linha.fila.ultima).filter(Boolean).sort().at(-1);
  const confirmadas = dados.linhas.filter(linha => linha.fila.confirmado);
  const pendentes = dados.linhas.filter(linha => linha.fila.pendente);
  const recuperar = dados.linhas.filter(linha => linha.fila.recuperar.length > 0);
  const emDia = dados.linhas.filter(linha => linha.fila.emDia);
  const iptuPrevisto = competenciaComIptu(competencia, dados.config.meses_iptu);
  const totalTipo = (tipo: "condominio" | "iptu") => dados.linhas.reduce((total, linha) => total + Math.round(linha.fila[tipo] * 100), 0) / 100;
  const valorCondominio = totalTipo("condominio");
  const valorIptu = totalTipo("iptu");
  const confirmadoSemValor = confirmadas.some(linha => linha.fila.faltaValor);
  const responsaveis = new Map(ativos.flatMap(({ contrato }) => contrato.responsavel_id && contrato.responsavel ? [[contrato.responsavel_id, contrato.responsavel.nome] as const] : []));
  const semAdministradora = dados.linhas.filter(
    (linha) =>
      linha.contrato.possui_condominio !== false && !linha.administradoraId,
  ).length;
  const temFiltroAvancado = !!(
    filtros.tipo ||
    filtros.administradoraId ||
    filtros.metodo
  );
  const base = { mes: params.mes };
  const linhasOrdenadas = linhas.toSorted((a, b) => {
    const porPrioridade = prioridade(a) - prioridade(b);
    return porPrioridade || a.imovel.localeCompare(b.imovel, "pt-BR");
  });
  const hrefDetalhe = (linha: Linha) =>
    hrefPainel(params, { detalhe: linha.contratoId });
  const situacoes = [
    [null, "Todos"],
    ["conferir", "A conferir / aguardando retorno"],
    ["confirmado", "Débito confirmado"],
    ["recuperar", "A recuperar"],
    ["em_dia", "Em dia"],
    ["verificado", "Concluídos"],
  ] as const;

  return (
    <div className="space-y-3">
      <section className={CARD_CLASS + " space-y-3 p-3 sm:p-4"} aria-label="Resumo da competência">
        <div className="flex flex-wrap justify-between gap-2 text-xs text-ink-muted">
          <strong className="text-ink">Posição da carteira</strong>
          <span>Última conferência: {ultima ? dataBR(ultima.slice(0, 10)) : "sem registro"}</span>
          <span>Cobertura: {conferidos} de {ativos.length} contratos ativos</span>
        </div>
        {dados.saldosDisponiveis ? (
          <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2 text-xs text-ink-muted">
            <strong className="text-ink">Em aberto na origem: {moeda(valorCondominio + valorIptu)}{confirmadoSemValor && " + valores a apurar"}</strong>
            <span>Condomínio: {moeda(valorCondominio)}</span>
            <span>IPTU/TLP: {moeda(valorIptu)}{!iptuPrevisto && " · Sem parcela prevista no mês"}</span>
          </p>
        ) : <p role="alert" className="text-sm text-amber-800">Não foi possível carregar os valores em aberto.</p>}
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Indicador rotulo="Com débito confirmado" valor={confirmadas.length} detalhe="Imóveis" ativo={params.situacao === "confirmado"} href={hrefPainel(params, { situacao: "confirmado", detalhe: null })} tom={confirmadas.length ? "debito" : "espera"} />
          <Indicador rotulo="A conferir / aguardando retorno" valor={pendentes.length} detalhe="Imóveis" ativo={params.situacao === "conferir"} href={hrefPainel(params, { situacao: "conferir", detalhe: null })} tom="alerta" />
          <Indicador rotulo="Pago pela Sacra, a recuperar" valor={recuperar.length} detalhe={dados.saldosDisponiveis ? moeda(recuperar.reduce((n, l) => n + l.fila.valorRecuperar, 0)) : "Saldo indisponível"} ativo={params.situacao === "recuperar"} href={hrefPainel(params, { situacao: "recuperar", detalhe: null })} tom="espera" />
          <Indicador rotulo="Em dia" valor={emDia.length} detalhe="Imóveis" ativo={params.situacao === "em_dia"} href={hrefPainel(params, { situacao: "em_dia", detalhe: null })} tom="ok" />
        </div>
        <details className="text-xs text-ink-muted"><summary className="cursor-pointer font-medium">Rotina de fechamento</summary><p className="mt-2">Dia 15: confirme pendências e registre o envio das guias. Fechamento em {dataBR(ultimoDiaUtilFinanceiro(competencia))}: reconsulte a origem.</p></details>
      </section>

      {semAdministradora > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink-muted">
          <p>
            <strong>{semAdministradora}</strong> sem administradora vinculada.
          </p>
          <Link
            href={hrefPainel(base, { adm: "sem", situacao: null })}
            className="text-xs font-semibold underline underline-offset-2"
          >
            Resolver cadastros
          </Link>
        </div>
      )}

      <section className={CARD_CLASS + " p-3"} aria-label="Fila por imóvel">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Fila por imóvel</h2>
          <span className="text-xs text-ink-muted">{linhasOrdenadas.length} de {dados.linhas.length} imóveis</span>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Filtrar por situação">
          {situacoes.map(([valor, rotulo]) => {
            const ativo = (params.situacao ?? null) === valor;
            return (
              <Link
                key={valor ?? "todos"}
                href={hrefPainel(params, {
                  situacao: valor,
                  detalhe: null,
                })}
                scroll={false}
                aria-current={ativo ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${ativo ? "bg-brand text-white" : "bg-background text-ink-muted hover:text-ink"}`}
              >
                {rotulo}
              </Link>
            );
          })}
        </div>

        <form method="get" className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          {params.mes && <input type="hidden" name="mes" value={params.mes} />}
          {params.situacao && (
            <input type="hidden" name="situacao" value={params.situacao} />
          )}
          <label className="block">
            <span className="sr-only">Buscar imóvel</span>
            <span className="relative block">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                name="q"
                defaultValue={filtros.q ?? ""}
                placeholder="Buscar imóvel, inquilino ou administradora"
                className={`${INPUT_CLASS} pl-9`}
              />
            </span>
          </label>
          <button type="submit" className={SECONDARY_BUTTON_CLASS}>
            Buscar
          </button>

          <details open={temFiltroAvancado} className="group sm:col-span-2">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-ink-muted hover:text-ink">
              <SlidersHorizontal size={14} aria-hidden="true" />
              Mais filtros
              <ChevronDown
                size={14}
                className="transition group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2 xl:grid-cols-4">
              <label>
                <span className={ROTULO}>Tipo</span>
                <select
                  name="tipo"
                  defaultValue={filtros.tipo ?? ""}
                  className={INPUT_CLASS}
                >
                  <option value="">Condomínio e IPTU/TLP</option>
                  <option value="condominio">Condomínio</option>
                  <option value="iptu_tlp">IPTU/TLP</option>
                </select>
              </label>
              <label>
                <span className={ROTULO}>Administradora</span>
                <select
                  name="adm"
                  defaultValue={filtros.administradoraId ?? ""}
                  className={INPUT_CLASS}
                >
                  <option value="">Todas</option>
                  <option value="sem">Sem administradora</option>
                  {dados.administradoras.map((administradora) => (
                    <option key={administradora.id} value={administradora.id}>
                      {administradora.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={ROTULO}>Método</span>
                <select
                  name="metodo"
                  defaultValue={filtros.metodo ?? ""}
                  className={INPUT_CLASS}
                >
                  <option value="">Todos</option>
                  <option value="portal">Portal</option>
                  <option value="email">E-mail</option>
                  <option value="outro">Outro</option>
                </select>
              </label>
              <label>
                <span className={ROTULO}>Responsável pelo contrato</span>
                <select name="responsavel" defaultValue={params.responsavel ?? ""} className={INPUT_CLASS}>
                  <option value="">Todos</option>
                  {[...responsaveis].map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
                </select>
              </label>
              <div className="flex items-center gap-3 sm:col-span-2 xl:col-span-4">
                <button type="submit" className={SECONDARY_BUTTON_CLASS}>
                  Aplicar filtros
                </button>
                <Link
                  href={hrefPainel(base, {})}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Limpar
                </Link>
              </div>
            </div>
          </details>
        </form>
      </section>

      {perms.operar && linhasOrdenadas.length > 0 && (
        <details className={`${CARD_CLASS} group p-4`}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink">
            Ações em lote
            <ChevronDown
              size={16}
              className="text-ink-muted transition group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <form
            id="lote-debitos"
            action={acaoEmLote}
            className="mt-4 grid gap-3 border-t border-border pt-4 md:grid-cols-[1fr_1fr_auto] md:items-end"
          >
            <input type="hidden" name="competencia" value={competencia} />
            <label>
              <span className={ROTULO}>Com os imóveis selecionados</span>
              <select name="acao" defaultValue="" className={INPUT_CLASS}>
                <option value="">Escolha a ação…</option>
                <option value="cond_sem_debito">Condomínio sem débito</option>
                <option value="iptu_sem_debito">IPTU/TLP sem débito</option>
                <option value="ambos_sem_debito">Tudo sem débito</option>
                <option value="enviar_solicitacao">
                  Pedir posição à administradora
                </option>
                <option value="alterar_administradora">
                  Alterar administradora
                </option>
              </select>
            </label>
            <label>
              <span className={ROTULO}>Administradora de destino</span>
              <select
                name="nova_administradora_id"
                defaultValue=""
                className={INPUT_CLASS}
              >
                <option value="">Somente ao alterar administradora</option>
                {dados.administradoras
                  .filter((administradora) => administradora.ativa)
                  .map((administradora) => (
                    <option key={administradora.id} value={administradora.id}>
                      {administradora.nome}
                    </option>
                  ))}
              </select>
            </label>
            <BotaoEnviar
              className={PRIMARY_BUTTON_CLASS}
              textoEnviando="Aplicando…"
            >
              Aplicar
            </BotaoEnviar>
          </form>
        </details>
      )}

      {linhasOrdenadas.length === 0 ? (
        <div className={`${CARD_CLASS} px-6 py-12 text-center`}>
          <Check size={28} className="mx-auto text-emerald-600" />
          <p className="mt-3 text-sm font-semibold text-ink">
            Nada encontrado nesta visão
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Ajuste os filtros ou consulte outra situação.
          </p>
        </div>
      ) : (
        <>
          <div className={`${CARD_CLASS} hidden overflow-x-auto lg:block`}>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-background/70 text-xs font-semibold text-ink-muted">
                <tr>
                  {perms.operar && (
                    <th className="w-10 px-3 py-3">
                      <SelecionarTodos formId="lote-debitos" />
                    </th>
                  )}
                  <th className="px-3 py-3 font-medium">Imóvel</th>
                  <th className="px-3 py-3 font-medium">Condomínio</th>
                  <th className="px-3 py-3 font-medium">IPTU/TLP</th>
                  <th className="px-3 py-3 font-medium">Saldo e referência</th>
                  <th className="min-w-[210px] px-3 py-3 font-medium">
                    Próxima ação
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {linhasOrdenadas.map((linha) => {
                  const acao = proximaAcao(linha);
                  return (
                    <tr
                      key={linha.contratoId}
                      className="hover:bg-background/60"
                    >
                      {perms.operar && (
                        <td className="px-3 py-3 align-top">
                          <input
                            type="checkbox"
                            name="contratos"
                            value={linha.contratoId}
                            form="lote-debitos"
                            aria-label={`Selecionar ${linha.imovel}`}
                          />
                        </td>
                      )}
                      <td className="max-w-[330px] px-3 py-3 align-top">
                        <Link
                          href={hrefDetalhe(linha)}
                          scroll={false}
                          className="font-semibold text-ink hover:text-brand hover:underline"
                        >
                          {linha.imovel}
                        </Link>
                        <p className="mt-1 truncate text-xs text-ink-muted">
                          {[linha.inquilino, linha.administradoraNome]
                            .filter(Boolean)
                            .join(" · ") || "Sem informações complementares"}
                        </p>
                      </td>
                      <td className="px-3 py-3 align-top">
                        <SituacaoEncargo linha={linha} tipo="condominio" />
                      </td>
                      <td className="px-3 py-3 align-top">
                        <SituacaoEncargo linha={linha} tipo="iptu_tlp" semParcela={!iptuPrevisto} />
                      </td>
                      <td className="px-3 py-3 align-top"><Saldo linha={linha} disponivel={dados.saldosDisponiveis} /></td>
                      <td className="px-3 py-3 align-top">
                        <p className={`mb-2 text-xs ${TOM_ACAO[acao.tom]}`}>
                          {acao.texto}
                        </p>
                        {perms.operar ? (
                          <AcoesRapidas
                            linha={linha}
                            competencia={competencia}
                            hrefDetalhe={hrefDetalhe(linha)}
                          />
                        ) : (
                          <Link
                            href={hrefDetalhe(linha)}
                            scroll={false}
                            className="text-xs font-semibold text-brand hover:underline"
                          >
                            Ver detalhes
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="space-y-2 lg:hidden">
            {perms.operar && (
              <li className="flex items-center gap-2 px-1 text-xs text-ink-muted">
                <SelecionarTodos formId="lote-debitos" /> Selecionar todos
              </li>
            )}
            {linhasOrdenadas.map((linha) => {
              const acao = proximaAcao(linha);
              return (
                <li key={linha.contratoId} className={CARD_CLASS + " p-3"}>
                  <div className="flex items-start gap-3">
                    {perms.operar && (
                      <input
                        type="checkbox"
                        name="contratos"
                        value={linha.contratoId}
                        form="lote-debitos"
                        className="mt-1"
                        aria-label={`Selecionar ${linha.imovel}`}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <Link
                        href={hrefDetalhe(linha)}
                        scroll={false}
                        className="font-semibold text-ink"
                      >
                        {linha.imovel}
                      </Link>
                      <p className="mt-1 truncate text-xs text-ink-muted">
                        {[linha.inquilino, linha.administradoraNome]
                          .filter(Boolean)
                          .join(" · ") || "Sem informações complementares"}
                      </p>
                      <div className="mt-2"><Saldo linha={linha} disponivel={dados.saldosDisponiveis} /></div>
                      <p className={"mt-2 text-xs " + TOM_ACAO[acao.tom]}>{acao.texto}</p>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <p className="mb-1 text-ink-muted">Condomínio</p>
                          <SituacaoEncargo linha={linha} tipo="condominio" />
                        </div>
                        <div>
                          <p className="mb-1 text-ink-muted">IPTU/TLP</p>
                          <SituacaoEncargo linha={linha} tipo="iptu_tlp" semParcela={!iptuPrevisto} />
                        </div>
                      </div>
                      <p className={`mt-3 text-xs ${TOM_ACAO[acao.tom]}`}>
                        {acao.texto}
                      </p>
                      {perms.operar && (
                        <div className="mt-3">
                          <AcoesRapidas
                            linha={linha}
                            competencia={competencia}
                            hrefDetalhe={hrefDetalhe(linha)}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
