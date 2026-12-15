import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, Landmark, Mail } from "lucide-react";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import { BotaoEnviar } from "@/components/botao-enviar";
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import {
  METODOS_CONSULTA,
  SITUACOES_FILTRO,
  TIPOS_VERIFICACAO,
  competenciaDe,
  filtrarLinhas,
  normalizarCompetencia,
  rotuloCompetencia,
  somarMeses,
  type FiltrosPainel,
} from "@/lib/debitos/regras";
import { gerarCompetencia } from "@/lib/debitos/rotina";
import { obterProvedorTributos } from "@/lib/debitos/tributos";
import { hojeISO } from "@/lib/data-br";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { enviarSolicitacaoAgora, gerarCompetenciaManual } from "./actions";
import { carregarDetalhe, carregarPainel, carregarPermissoes } from "./dados";
import { zohoLocacaoConfigurado } from "@/lib/debitos/zoho-respostas";
import { Administradoras } from "./_componentes/administradoras";
import { Configuracoes } from "./_componentes/configuracoes";
import { DetalheImovel } from "./_componentes/detalhe-imovel";
import { ModalDetalhe } from "./_componentes/modal-detalhe";
import { Painel } from "./_componentes/painel";
import { Solicitacoes } from "./_componentes/solicitacoes";
import { hrefPainel } from "./_componentes/ui";

const ABAS = [
  ["painel", "Conferência do mês"],
  ["solicitacoes", "Solicitações"],
  ["ajustes", "Ajustes"],
] as const;
type Aba = (typeof ABAS)[number][0];

const daLista = <T extends string>(lista: readonly T[], valor: string | undefined): T | null => ((lista as readonly string[]).includes(valor ?? "") ? (valor as T) : null);

export default async function ControleDebitosPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; mes?: string; q?: string; situacao?: string; tipo?: string; adm?: string; metodo?: string; detalhe?: string; responsavel?: string }>;
}) {
  const sp = await searchParams;
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.tenant_id) redirect("/login");
  const supabase = await createClient();
  const perms = await carregarPermissoes(supabase, user.id, usuario.nivel_acesso);
  if (!perms.ver) redirect("/");
  const tenantId = usuario.tenant_id;

  const atual = competenciaDe(hojeISO());
  const competencia = normalizarCompetencia(sp.mes) ?? atual;
  const abaLegada = sp.aba === "administradoras" || sp.aba === "configuracoes" ? "ajustes" : sp.aba === "iptu" ? "painel" : sp.aba;
  const aba: Aba = daLista(
    ABAS.map((a) => a[0]),
    abaLegada
  ) ?? "painel";

  let dados = await carregarPainel(supabase, tenantId, competencia);
  // Se o mês corrente ainda não foi gerado (ou entrou contrato novo), gera ao abrir —
  // a rotina diária faz o mesmo; a restrição única do banco impede duplicidade.
  if (competencia === atual && perms.operar && dados.config.geracao_automatica) {
    const semConferencia = dados.contratos.some((c) => c.ativo && !dados.verificacoes.some((v) => v.contrato_id === c.id));
    if (semConferencia) {
      const r = await gerarCompetencia(supabase, tenantId, competencia, { autor: { id: user.id, nome: usuario.nome }, config: dados.config });
      if (r.criadas > 0) dados = await carregarPainel(supabase, tenantId, competencia);
    }
  }

  const filtros: FiltrosPainel = {
    q: (sp.q ?? "").trim().slice(0, 80) || undefined,
    situacao: daLista(SITUACOES_FILTRO, sp.situacao),
    tipo: daLista(TIPOS_VERIFICACAO, sp.tipo) ?? (sp.aba === "iptu" ? "iptu_tlp" : null),
    administradoraId: sp.adm === "sem" || dados.administradoras.some((a) => a.id === sp.adm) ? sp.adm : null,
    metodo: daLista(METODOS_CONSULTA, sp.metodo),
  };
  const visao = daLista(["confirmado", "conferir", "recuperar", "em_dia"] as const, sp.situacao);
  const responsavel = sp.responsavel && dados.linhas.some(l => l.contrato.responsavel_id === sp.responsavel) ? sp.responsavel : undefined;
  const params: Record<string, string | undefined> = {
    aba: aba === "painel" ? undefined : aba,
    mes: competencia === atual ? undefined : competencia.slice(0, 7),
    q: filtros.q,
    situacao: visao ?? filtros.situacao ?? undefined,
    responsavel,
    tipo: filtros.tipo ?? undefined,
    adm: filtros.administradoraId ?? undefined,
    metodo: filtros.metodo ?? undefined,
  };
  const idsFiltrados = new Set(filtrarLinhas(dados.linhas, { ...filtros, tipo: visao ? null : filtros.tipo }).map((l) => l.contratoId));
  const linhasFiltradas = dados.linhas.filter(l => {
    if (!idsFiltrados.has(l.contratoId)) return false;
    if (responsavel && l.contrato.responsavel_id !== responsavel) return false;
    const tipo = filtros.tipo;
    if (visao === "confirmado") return tipo ? l.fila.tiposConfirmados.includes(tipo) : l.fila.confirmado;
    if (visao === "conferir") return tipo ? l.fila.tiposPendentes.includes(tipo) : l.fila.pendente;
    if (visao === "recuperar") return l.fila.recuperar.some(p => !tipo || p.tipo === tipo);
    if (visao === "em_dia") return l.fila.emDia;
    return true;
  });

  const linhaDetalhe = sp.detalhe ? dados.linhas.find((l) => l.contratoId === sp.detalhe) : undefined;
  const [detalhe, eventosRecentes] = await Promise.all([
    linhaDetalhe
      ? carregarDetalhe(supabase, linhaDetalhe.contratosHistoricos, [linhaDetalhe.verificacaoCondominio?.id, linhaDetalhe.verificacaoIptu?.id].filter(Boolean) as string[])
      : Promise.resolve(null),
    aba === "ajustes" ? supabase.from("debitos_eventos").select("*").order("criado_em", { ascending: false }).limit(40) : Promise.resolve({ data: [] }),
  ]);
  const urlIptu = obterProvedorTributos(dados.config).urlConsulta(null);
  const mesHref = (c: string) => hrefPainel({ aba: params.aba }, { mes: c === atual ? null : c.slice(0, 7) });
  const naoGerada = dados.verificacoes.length === 0 && dados.contratos.some((c) => c.ativo);

  return (
    <div className="space-y-5">
      <header className="overflow-hidden rounded-xl border border-border border-t-[3px] border-t-brand bg-surface shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Débitos e encargos</h1>
            <p className="mt-0.5 text-sm text-ink-muted">Condomínio e IPTU/TLP por imóvel</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs font-medium text-ink-muted">Competência</span>
            <nav aria-label="Navegar entre competências" className="inline-flex items-center rounded-lg border border-border">
              <Link href={mesHref(somarMeses(competencia, -1))} aria-label="Mês anterior" className="grid size-11 place-items-center rounded-l-lg text-ink-muted hover:bg-background focus-visible:outline-offset-[-2px]">
                <ChevronLeft size={16} aria-hidden />
              </Link>
              <span className="px-1 text-center text-sm font-semibold text-ink">{rotuloCompetencia(competencia)}</span>
              <Link href={mesHref(somarMeses(competencia, 1))} aria-label="Próximo mês" className="grid size-11 place-items-center rounded-r-lg text-ink-muted hover:bg-background focus-visible:outline-offset-[-2px]">
                <ChevronRight size={16} aria-hidden />
              </Link>
            </nav>
            {competencia !== atual && <Link href={mesHref(atual)} className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-medium text-brand hover:bg-brand-soft">Mês atual</Link>}
          </div>
        </div>
        <nav aria-label="Seções de débitos e encargos" className="flex flex-wrap gap-x-4 border-t border-border px-4 sm:px-5">
          {ABAS.map(([id, rotulo]) => (
            <Link
              key={id}
              aria-current={aba === id ? "page" : undefined}
              href={hrefPainel({ mes: params.mes }, { aba: id === "painel" ? null : id })}
              className="inline-flex min-h-11 items-center gap-1.5 border-b-2 border-transparent text-sm font-medium text-ink-muted hover:text-brand aria-[current=page]:border-brand aria-[current=page]:text-brand"
            >
              {rotulo}
              {id === "solicitacoes" && dados.respostasZoho.length > 0 && (
                <span className="rounded-full bg-brand-soft px-1.5 text-xs tabular-nums text-brand" aria-label={dados.respostasZoho.length + " respostas"}>{dados.respostasZoho.length}</span>
              )}
            </Link>
          ))}
        </nav>
        {aba === "painel" && (
          <div className="flex flex-wrap gap-2 border-t border-border px-4 py-2 sm:px-5">
            {perms.operar && (
              <form action={enviarSolicitacaoAgora}>
                <input type="hidden" name="competencia" value={competencia} />
                <BotaoComConfirmacao className={PRIMARY_BUTTON_CLASS} textoEnviando="Solicitando…"
                  mensagem="Enviar agora um e-mail por administradora consultada por e-mail que ainda não recebeu a solicitação nesta competência?">
                  <Mail size={16} aria-hidden /> Pedir posição de débitos
                </BotaoComConfirmacao>
              </form>
            )}
            <Link href={hrefPainel({ mes: params.mes }, { tipo: "iptu_tlp", situacao: "conferir" })} className={SECONDARY_BUTTON_CLASS}>
              <Landmark size={16} aria-hidden /> Verificar IPTU/TLP
            </Link>
            {filtros.tipo === "iptu_tlp" && (
              <a href={urlIptu} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand hover:underline">
                Abrir consulta oficial da Receita
              </a>
            )}
          </div>
        )}
      </header>

      {naoGerada && aba !== "ajustes" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p>As conferências de {rotuloCompetencia(competencia)} ainda não foram geradas.</p>
          {perms.operar && (
            <form action={gerarCompetenciaManual}>
              <input type="hidden" name="competencia" value={competencia} />
              <BotaoEnviar className={PRIMARY_BUTTON_CLASS} textoEnviando="Gerando…">
                Gerar conferências deste mês
              </BotaoEnviar>
            </form>
          )}
        </div>
      )}

      {aba === "painel" && <Painel dados={dados} linhas={linhasFiltradas} competencia={competencia} params={params} filtros={filtros} perms={perms} />}
      {aba === "solicitacoes" && <Solicitacoes dados={dados} competencia={competencia} params={params} perms={perms} agoraIso={new Date().toISOString()} zohoConfigurado={zohoLocacaoConfigurado()} />}
      {aba === "ajustes" && (
        <div className="space-y-8">
          <section className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Administradoras</h2>
              <p className="text-sm text-ink-muted">Cadastre os contatos e defina como cada condomínio é consultado.</p>
            </div>
            <Administradoras dados={dados} perms={perms} />
          </section>
          <section className="space-y-3 border-t border-border pt-7">
            <div>
              <h2 className="text-base font-semibold text-ink">Automação e preferências</h2>
              <p className="text-sm text-ink-muted">Ajustes menos frequentes da rotina mensal.</p>
            </div>
            <Configuracoes config={dados.config} eventos={eventosRecentes.data ?? []} perms={perms} />
          </section>
        </div>
      )}

        <details className="group w-full rounded-xl border border-border bg-surface">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand">
            Consultas e exportação
            <ChevronRight size={16} className="shrink-0 transition-transform group-open:rotate-90"/>
          </summary>
        <div className="grid gap-2 border-t border-border p-3 sm:grid-cols-2">
          <Link href="/locacao/emails" className="flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink-muted hover:border-brand/30 hover:text-brand">E-mails da Locação</Link>
          <Link href="/locacao?aba=inadimplencias" className="flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink-muted hover:border-brand/30 hover:text-brand">Consultar contas da locação</Link>
          <Link href="/locacao/debitos/administradoras-sem-resposta" className="flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink-muted hover:border-brand/30 hover:text-brand">Administradoras sem resposta recorrente</Link>
          <Link href="/locacao/debitos/relatorio-administradoras" className="flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink-muted hover:border-brand/30 hover:text-brand">Exportar contratos, administradoras e telefones (CSV)</Link>
        </div>
        </details>

      {linhaDetalhe && detalhe && (
        <ModalDetalhe key={linhaDetalhe.contratoId} titulo={linhaDetalhe.imovel} subtitulo={`Conferência de ${rotuloCompetencia(competencia)}`} hrefFechar={hrefPainel(params, {})}>
          <DetalheImovel
            linha={linhaDetalhe}
            competencia={competencia}
            tenantId={tenantId}
            administradoras={dados.administradoras}
            solicitacoes={dados.solicitacoes}
            respostasZoho={dados.respostasZoho}
            detalhe={detalhe}
            urlIptu={urlIptu}
            perms={perms}
          />
        </ModalDetalhe>
      )}
    </div>
  );
}
