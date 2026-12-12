import Link from "next/link";
import { ExternalLink, Globe, Mail, Paperclip } from "lucide-react";
import { BotaoCopiarLink } from "@/components/botao-copiar-link";
import { BotaoEnviar } from "@/components/botao-enviar";
import { INPUT_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import type { PermissoesDebitos } from "@/lib/debitos/permissoes";
import { ROTULO_METODO, ROTULO_STATUS, ROTULO_TIPO, rotuloCompetencia, rotuloAdministradora, rotuloCompetenciaCurto, type StatusVerificacao, type TipoVerificacao } from "@/lib/debitos/regras";
import { inscricaoParaCopiar } from "@/lib/debitos/tributos";
import { formatarDataHoraBR } from "@/lib/data-br";
import type { Tables } from "@/lib/database.types";
import { acoesDoDebito, ETAPAS_DEBITO, situacaoOperacional } from "@/lib/debitos/fila";
import { registrarEtapaDebito, removerDebito, salvarVinculoCondominio } from "../actions";
import type { Administradora, DadosPainel, DetalheContrato, RespostaZoho, Solicitacao } from "../dados";
import { FormConferencia } from "./form-conferencia";
import { ROTULO, SeloStatus, dataBR, moeda } from "./ui";

type Linha = DadosPainel["linhas"][number];

function Bloco({ titulo, selo, children }: { titulo: string; selo?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border/70 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-ink">{titulo}</h3>
        {selo}
      </div>
      {children}
    </section>
  );
}

function Conferido({ v }: { v: Tables<"debitos_verificacoes"> | null }) {
  if (!v?.verificado_em) return null;
  return (
    <p className="text-xs text-ink-muted">
      Conferido por {v.verificado_por_nome ?? "—"} em {formatarDataHoraBR(v.verificado_em)}.
    </p>
  );
}

const ACAO_ETAPA = {
  guia_enviada: "Registrar envio da guia",
  sacra_a_pagar: "Confirmar débito para pagamento pela Sacra",
  sacra_paga: "Registrar pagamento comprovado da Sacra",
  boleto_lancado: "Registrar lançamento no boleto",
  recuperado: "Confirmar recebimento",
  pago_na_origem: "Confirmar pagamento na origem",
} as const;

function AcoesDebito({ item }: { item: Tables<"debitos_itens"> }) {
  return acoesDoDebito(item.situacao, Boolean(item.anexo_caminho)).map(etapa => (
    <details key={etapa} className="rounded-lg border border-border bg-surface px-3 py-2 text-xs">
      <summary className="cursor-pointer font-semibold text-brand">{ACAO_ETAPA[etapa]}</summary>
      <form action={registrarEtapaDebito} className="mt-2 grid gap-2">
        <input type="hidden" name="item_id" value={item.id} />
        <input type="hidden" name="etapa" value={etapa} />
        <label>
          {etapa === "sacra_a_pagar" ? "Referência da reconsulta de fechamento" :
           etapa === "sacra_paga" ? "Referência do comprovante de pagamento da Sacra" :
           etapa === "boleto_lancado" ? "Referência do boleto" :
           etapa === "recuperado" ? "Referência do comprovante de recebimento" :
           etapa === "guia_enviada" ? "Referência do envio" : "Referência da confirmação de pagamento na origem"}
          <input required name="evidencia" maxLength={300} className={INPUT_CLASS} />
        </label>
        {etapa === "sacra_a_pagar" && <>
          <label>Validade da guia anexada<input type="date" required name="validade" className={INPUT_CLASS} /></label>
          <label className="flex items-center gap-2"><input type="checkbox" required name="sem_protesto" /> Consultei a origem novamente e confirmei que o débito está em aberto e sem protesto.</label>
        </>}
        {etapa === "boleto_lancado" && <label>Competência do boleto<input type="month" required name="competencia_boleto" className={INPUT_CLASS} /></label>}
        <BotaoEnviar textoEnviando="Registrando…" className={SECONDARY_BUTTON_CLASS}>Registrar no histórico</BotaoEnviar>
      </form>
    </details>
  ));
}

function ListaDebitos({ itens, tipo, podeOperar }: { itens: Tables<"debitos_itens">[]; tipo: TipoVerificacao; podeOperar: boolean }) {
  if (itens.length === 0) return null;
  return (
    <ul className="space-y-2">
      {itens.map((item) => {
        const etapa = situacaoOperacional(item.situacao);
        const emAberto = !etapa || etapa === "guia_enviada" || etapa === "sacra_a_pagar";
        return (
        <li key={item.id} className={"grid gap-2 rounded-lg border px-3 py-2 text-sm " + (emAberto ? "border-rose-200 bg-rose-50/50" : "border-border bg-background")}>
          <div className="min-w-0">
            <p className={"num font-semibold " + (emAberto ? "text-rose-800" : "text-brand")}>
              {moeda(item.valor === null ? null : Number(item.valor))}
              {item.vencimento ? <span className="font-normal text-ink-muted"> · vence em {dataBR(item.vencimento)}</span> : null}
            </p>
            <p className="text-xs text-ink-muted">
              {[
                item.referencia ? `${tipo === "iptu_tlp" ? "Exercício" : "Competência"} ${item.referencia}` : null,
                item.parcela ? `Parcela ${item.parcela}` : null,
                item.descricao,
                etapa ? ETAPAS_DEBITO[etapa] : item.situacao,
                item.observacao,
              ]
                .filter(Boolean)
                .join(" · ") || "Sem detalhes"}
            </p>
            <p className="text-[11px] text-ink-muted">
              Lançado por {item.criado_por_nome ?? "—"} em {formatarDataHoraBR(item.criado_em)}
              {item.anexo_caminho && (
                <>
                  {" · "}
                  <a href={`/locacao/debitos/anexo/${item.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand underline">
                    <Paperclip size={11} /> {item.anexo_nome ?? "anexo"}
                  </a>
                </>
              )}
            </p>
          </div>
          {podeOperar && <AcoesDebito item={item} />}
          {podeOperar && !etapa && (
            <form action={removerDebito}>
              <input type="hidden" name="item_id" value={item.id} />
              <button type="submit" className="text-xs text-rose-700 hover:underline">
                Remover
              </button>
            </form>
          )}
        </li>
      );})}
    </ul>
  );
}

export function DetalheImovel({
  linha,
  competencia,
  tenantId,
  administradoras,
  solicitacoes,
  respostasZoho,
  detalhe,
  urlIptu,
  perms,
}: {
  linha: Linha;
  competencia: string;
  tenantId: string;
  administradoras: Administradora[];
  solicitacoes: Solicitacao[];
  respostasZoho: RespostaZoho[];
  detalhe: DetalheContrato;
  urlIptu: string;
  perms: PermissoesDebitos;
}) {
  const c = linha.contrato;
  const adm = administradoras.find((a) => a.id === linha.administradoraId) ?? null;
  const vCond = linha.verificacaoCondominio;
  const vIptu = linha.verificacaoIptu;
  const itensCond = detalhe.itens.filter((i) => i.verificacao_id === vCond?.id);
  const itensIptu = detalhe.itens.filter((i) => i.verificacao_id === vIptu?.id);
  const solicitacao = vCond?.solicitacao_id ? solicitacoes.find((s) => s.id === vCond.solicitacao_id) : null;
  const respostas = solicitacao ? respostasZoho.filter(resposta => resposta.solicitacao_id === solicitacao.id) : [];
  const inscricao = inscricaoParaCopiar(linha.inscricao);
  const semCondominio = c.possui_condominio === false;

  // histórico agrupado por competência
  const porCompetencia = new Map<string, DetalheContrato["historico"]>();
  for (const h of detalhe.historico) porCompetencia.set(h.competencia, [...(porCompetencia.get(h.competencia) ?? []), h]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
        <p>
          {linha.inquilino ? `Inquilino: ${linha.inquilino}` : "Sem inquilino cadastrado"}
          {c.locador?.nome ? ` · Proprietário: ${c.locador.nome}` : ""}
        </p>
        <Link href={`/locacao/${c.id}`} className="text-xs font-medium text-brand hover:underline">
          Abrir contrato →
        </Link>
      </div>

      {/* ---------------- CONDOMÍNIO ---------------- */}
      <Bloco titulo="Condomínio" selo={<SeloStatus status={(vCond?.status === "com_debitos" && !linha.fila.tiposConfirmados.includes("condominio") ? undefined : vCond?.status) as StatusVerificacao | undefined} completo />}>
        <div className="space-y-3">
          {semCondominio ? (
            <p className="text-sm text-ink-muted">Este imóvel está marcado como sem condomínio.</p>
          ) : adm ? (
            <div className="rounded-lg bg-background px-3 py-3 text-sm">
              <p className="font-semibold text-ink">Administradora: {adm.nome}</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {ROTULO_METODO[adm.metodo_consulta as keyof typeof ROTULO_METODO]}
                {adm.telefone ? ` · ${adm.telefone}` : ""}
                {adm.email_solicitacao ? ` · ${adm.email_solicitacao}` : ""}
              </p>

              {adm.metodo_consulta === "portal" && (
                <div className="mt-3 space-y-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" /> Consulta online disponível
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {adm.portal_url ? (
                      <a href={adm.portal_url} target="_blank" rel="noopener noreferrer" className={SECONDARY_BUTTON_CLASS}>
                        <Globe size={15} /> Abrir portal <ExternalLink size={13} />
                      </a>
                    ) : (
                      <span className="text-xs text-amber-800">Cadastre o endereço do portal na administradora.</span>
                    )}
                    {adm.portal_login_proprio && <span className="text-xs text-ink-muted">A Sacra tem login próprio neste portal.</span>}
                  </div>
                  {(adm.portal_identificacao || adm.portal_orientacoes) && (
                    <p className="whitespace-pre-line text-xs text-ink-muted">
                      {adm.portal_identificacao ? `Para localizar a unidade: ${adm.portal_identificacao}\n` : ""}
                      {adm.portal_orientacoes ?? ""}
                    </p>
                  )}
                </div>
              )}

              {adm.metodo_consulta === "email" && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <Mail size={13} />
                  {solicitacao
                    ? `Solicitação enviada em ${formatarDataHoraBR(solicitacao.enviado_em)} para ${solicitacao.destinatario}.`
                    : "Consulta por e-mail: envie a solicitação pela aba Solicitações (um único e-mail com todas as unidades desta administradora)."}
                </p>
              )}

              {(c.condominio_nome || c.condominio_unidade || c.condominio_bloco || c.condominio_codigo_unidade) && (
                <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
                  {[
                    ["Condomínio", c.condominio_nome],
                    ["Unidade", c.condominio_unidade],
                    ["Bloco", c.condominio_bloco],
                    ["Código", c.condominio_codigo_unidade],
                  ]
                    .filter(([, v]) => v)
                    .map(([rot, v]) => (
                      <div key={rot}>
                        <dt className="text-ink-muted">{rot}</dt>
                        <dd className="font-semibold text-ink">{v}</dd>
                      </div>
                    ))}
                </dl>
              )}
            </div>
          ) : (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Nenhuma administradora vinculada a este imóvel. Preencha o vínculo logo abaixo para o Vitral saber se a conferência é por portal ou por e-mail.
            </p>
          )}

          {solicitacao?.resposta_observacao && <p className="rounded-lg bg-background p-3 text-sm">{solicitacao.resposta_observacao}</p>}
          {respostas.map(resposta => (
            <details key={resposta.id} className="rounded-lg border border-border p-3 text-sm">
              <summary className="cursor-pointer font-semibold">Resposta da administradora · {formatarDataHoraBR(resposta.recebido_em)}</summary>
              <p className="mt-2 break-words">{resposta.assunto}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-ink-muted">{resposta.resumo}</p>
            </details>
          ))}
          <ListaDebitos itens={itensCond} tipo="condominio" podeOperar={perms.operar} />
          <Conferido v={vCond} />
          {perms.operar && (
            <FormConferencia
              key={`cond-${vCond?.status}-${itensCond.length}`}
              contratoId={c.id}
              tenantId={tenantId}
              tipo="condominio"
              competencia={competencia}
              statusAtual={(vCond?.status as StatusVerificacao | undefined) ?? null}
              observacao={vCond?.observacao ?? null}
              debitosLancados={itensCond.length}
            />
          )}

          {perms.operar && (
            <details className="rounded-lg border border-border/60 px-3 py-2">
              <summary className="cursor-pointer text-xs font-semibold text-ink-muted hover:text-ink">Vínculo com o condomínio e a administradora</summary>
              <form action={salvarVinculoCondominio} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <input type="hidden" name="contrato_id" value={c.id} />
                <label className="block">
                  <span className={ROTULO}>Possui condomínio?</span>
                  <select name="possui_condominio" defaultValue={c.possui_condominio === null ? "" : c.possui_condominio ? "sim" : "nao"} className={INPUT_CLASS}>
                    <option value="">Não informado</option>
                    <option value="sim">Sim</option>
                    <option value="nao">Não</option>
                  </select>
                </label>
                <label className="block sm:col-span-1 lg:col-span-2">
                  <span className={ROTULO}>E-mail da administradora</span>
                  <input name="administradora" type="text" inputMode="email" autoComplete="off" spellCheck={false} defaultValue={rotuloAdministradora(administradoras.find((a) => a.id === c.administradora_id))} placeholder="ex.: boletos@administradora.com.br" className={INPUT_CLASS} />
                  <span className="mt-1 block text-xs text-ink-muted">Digite o e-mail. Se ainda não estiver cadastrada, a administradora é criada ao salvar.</span>
                </label>
                <label className="block">
                  <span className={ROTULO}>Nome do condomínio</span>
                  <input name="condominio_nome" defaultValue={c.condominio_nome ?? ""} className={INPUT_CLASS} />
                </label>
                <label className="block">
                  <span className={ROTULO}>Unidade</span>
                  <input name="condominio_unidade" defaultValue={c.condominio_unidade ?? ""} className={INPUT_CLASS} />
                </label>
                <label className="block">
                  <span className={ROTULO}>Bloco</span>
                  <input name="condominio_bloco" defaultValue={c.condominio_bloco ?? ""} className={INPUT_CLASS} />
                </label>
                <label className="block">
                  <span className={ROTULO}>E-mail específico (se houver)</span>
                  <input name="condominio_email" type="email" defaultValue={c.condominio_email ?? ""} className={INPUT_CLASS} />
                </label>
                <label className="block">
                  <span className={ROTULO}>Código da unidade na administradora</span>
                  <input name="condominio_codigo_unidade" defaultValue={c.condominio_codigo_unidade ?? ""} className={INPUT_CLASS} />
                </label>
                <label className="block">
                  <span className={ROTULO}>Inscrição do imóvel no DF</span>
                  <input name="inscricao_iptu" defaultValue={linha.inscricao ?? ""} className={INPUT_CLASS} />
                </label>
                <label className="block sm:col-span-2 lg:col-span-3">
                  <span className={ROTULO}>Observações</span>
                  <input name="condominio_observacoes" defaultValue={c.condominio_observacoes ?? ""} className={INPUT_CLASS} />
                </label>
                <div>
                  <BotaoEnviar className={SECONDARY_BUTTON_CLASS} textoEnviando="Salvando…">
                    Salvar vínculo
                  </BotaoEnviar>
                </div>
              </form>
            </details>
          )}
        </div>
      </Bloco>

      {/* ---------------- IPTU/TLP ---------------- */}
      <Bloco titulo="IPTU/TLP" selo={<SeloStatus status={(vIptu?.status === "com_debitos" && !linha.fila.tiposConfirmados.includes("iptu_tlp") ? undefined : vIptu?.status) as StatusVerificacao | undefined} completo />}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-background px-3 py-3 text-sm">
            <div className="mr-auto">
              <p className="text-xs text-ink-muted">Inscrição do imóvel no DF</p>
              <p className="num text-base font-semibold text-ink">{linha.inscricao ?? "Não cadastrada"}</p>
            </div>
            {inscricao && <BotaoCopiarLink texto={inscricao} rotulo="Copiar inscrição" />}
            <a href={urlIptu} target="_blank" rel="noopener noreferrer" className={SECONDARY_BUTTON_CLASS}>
              Consultar IPTU/TLP <ExternalLink size={13} />
            </a>
          </div>
          <p className="text-xs text-ink-muted">A consulta é feita por você no serviço oficial da Receita do DF; o Vitral não acessa o site. Depois, registre o resultado aqui.</p>
          <ListaDebitos itens={itensIptu} tipo="iptu_tlp" podeOperar={perms.operar} />
          <Conferido v={vIptu} />
          {perms.operar && (
            <FormConferencia
              key={`iptu-${vIptu?.status}-${itensIptu.length}`}
              contratoId={c.id}
              tenantId={tenantId}
              tipo="iptu_tlp"
              competencia={competencia}
              statusAtual={(vIptu?.status as StatusVerificacao | undefined) ?? null}
              observacao={vIptu?.observacao ?? null}
              debitosLancados={itensIptu.length}
            />
          )}
        </div>
      </Bloco>

      {detalhe.historico.some(h => h.competencia <= competencia && h.id !== vCond?.id && h.id !== vIptu?.id && h.itens.length) && (
        <Bloco titulo="Débitos do histórico da unidade">
          <div className="space-y-3">
            {detalhe.historico.filter(h => h.competencia <= competencia && h.id !== vCond?.id && h.id !== vIptu?.id && h.itens.length).map(h => (
              <details key={h.id} className="rounded-lg border border-border p-3">
                <summary className="cursor-pointer text-sm font-semibold">{ROTULO_TIPO[h.tipo as TipoVerificacao]} · {rotuloCompetencia(h.competencia)}</summary>
                <div className="mt-2"><ListaDebitos itens={h.itens} tipo={h.tipo as TipoVerificacao} podeOperar={perms.operar} /></div>
              </details>
            ))}
          </div>
        </Bloco>
      )}

      {/* ---------------- HISTÓRICO ---------------- */}
      <Bloco titulo="Histórico de conferências">
        {porCompetencia.size === 0 ? (
          <p className="text-sm text-ink-muted">Ainda não há conferências registradas para este imóvel.</p>
        ) : (
          <ul className="divide-y divide-border">
            {[...porCompetencia.entries()].map(([comp, lista]) => (
              <li key={comp} className={`grid gap-2 py-2.5 sm:grid-cols-[90px_1fr] ${comp === competencia ? "font-medium" : ""}`}>
                <span className="num text-xs font-semibold text-ink">{rotuloCompetenciaCurto(comp)}</span>
                <div className="space-y-1">
                  {lista
                    .sort((a, b) => a.tipo.localeCompare(b.tipo))
                    .map((h) => {
                      const total = h.itens.reduce((s, i) => s + Number(i.valor ?? 0), 0);
                      return (
                        <p key={h.id} className="text-xs text-ink-muted">
                          <span className="text-ink">{ROTULO_TIPO[h.tipo as TipoVerificacao]}:</span> {ROTULO_STATUS[h.status as StatusVerificacao]}
                          {h.status === "com_debitos" && total > 0 ? ` · ${moeda(total)}` : ""}
                          {h.verificado_em ? ` · verificado em ${dataBR(h.verificado_em)} por ${h.verificado_por_nome ?? "—"}` : ""}
                        </p>
                      );
                    })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Bloco>

      {detalhe.eventos.length > 0 && (
        <details className="rounded-xl border border-border/70 px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-ink-muted hover:text-ink">Registro de atividades ({detalhe.eventos.length})</summary>
          <ol className="mt-3 space-y-2">
            {detalhe.eventos.map((e) => (
              <li key={e.id} className="border-l-2 border-border pl-3 text-xs">
                <p className="text-ink">{e.descricao}</p>
                <p className="text-ink-muted">
                  {e.usuario_nome ?? "—"} · {formatarDataHoraBR(e.criado_em)}
                </p>
              </li>
            ))}
          </ol>
        </details>
      )}
      <p className="text-[11px] text-ink-muted">Competência em conferência: {rotuloCompetencia(competencia)}.</p>
    </div>
  );
}
