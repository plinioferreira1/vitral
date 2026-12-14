import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { CARD_CLASS, INPUT_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { VoltarLink } from "@/components/voltar-link";
import { BotaoCopiarLink } from "@/components/botao-copiar-link";
import { GerenciarLinkAssinatura } from "@/components/gerenciar-link-assinatura";
import { SeloSituacaoLink } from "@/components/selo-situacao-link";
import { EXPLICACAO_SITUACAO, situacaoLink } from "@/lib/assinaturas/link";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import { obterSiteUrl } from "@/lib/site-url";
import { cancelarCartaProposta, salvarResponsavelCartaProposta } from "../actions";
import { apagarCartaProposta } from "../bulk-actions";
import { BotaoEnviar } from "@/components/botao-enviar";

const STATUS_COR: Record<string, string> = {
  pendente: "bg-amber-50 text-amber-700 border-amber-100",
  assinado: "bg-emerald-50 text-emerald-700 border-emerald-100",
  cancelado: "bg-stone-100 text-stone-500 border-stone-200",
};

const STATUS_LABEL: Record<string, string> = {
  pendente: "Aguardando assinatura",
  assinado: "Assinado",
  cancelado: "Cancelado",
};

function brl(v: number | null): string {
  if (v === null) return "—";
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function PropostaDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: propostaRaw } = await supabase
    .from("cartas_proposta")
    .select(
      "*, imoveis ( endereco ), clientes!cartas_proposta_proponente_id_fkey ( nome, cpf_cnpj ), usuarios!cartas_proposta_criado_por_fkey ( nome ), responsavel:usuarios!cartas_proposta_responsavel_id_fkey ( id, nome )"
    )
    .eq("id", id)
    .single();

  if (!propostaRaw) notFound();

  const p = propostaRaw as unknown as {
    id: string;
    status: string;
    valor_total: number | null;
    prazo_dias_validade: number | null;
    observacoes: string | null;
    codigo_san: string | null;
    imoveis: { endereco: string } | null;
    clientes: { nome: string; cpf_cnpj: string | null } | null;
    usuarios: { nome: string } | null;
    responsavel: { id: string; nome: string } | null;
  };

  const [{ data: membros }, { data: condicoes }, { data: signatarios }, siteUrl, { usuario: logado }] = await Promise.all([
    supabase.from("usuarios").select("id, nome").eq("ativo", true).order("nome"),
    supabase
      .from("carta_proposta_condicoes")
      .select("descricao, valor")
      .eq("carta_proposta_id", id)
      .order("ordem", { ascending: true }),
    supabase
      .from("carta_proposta_signatarios")
      .select("*")
      .eq("carta_proposta_id", id)
      .order("ordem", { ascending: true }),
    obterSiteUrl(),
    getUsuarioAtual(),
  ]);
  const podeGerenciarLinks = !!logado?.ativo && GESTORES.includes(logado.nivel_acesso);

  return (
    <div className="mx-auto w-full min-w-0 space-y-4">
      <div className="v08-card v08-marca rounded-xl border border-border bg-surface p-4 shadow-sm">
        <VoltarLink href="/propostas" label="Cartas Proposta" />
        <div className="flex flex-wrap items-center gap-3">
          <CabecalhoPagina titulo={p.imoveis?.endereco ?? "Imóvel não informado"} />
          <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_COR[p.status]}`}>
            {STATUS_LABEL[p.status]}
          </span>
          {p.status === "pendente" && (
            <Link
              href={`/propostas/${p.id}/editar`}
              className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline"
            >
              Editar
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-ink-muted">Proponente: {p.clientes?.nome ?? "—"}</p>
        <p className="mt-0.5 text-xs text-ink-muted">Criado por: {p.usuarios?.nome ?? "—"}</p>
        <form action={salvarResponsavelCartaProposta} className="mt-4 flex flex-wrap items-center gap-3">
          <input type="hidden" name="id" value={p.id} />
          <label htmlFor="responsavel-proposta" className="text-sm text-ink-muted">Responsável:</label>
          <select
            id="responsavel-proposta" name="responsavel_id"
            defaultValue={p.responsavel?.id ?? ""}
            className={`${INPUT_CLASS} min-h-11 w-full text-base sm:w-auto sm:text-sm`}
          >
            <option value="">Ninguém</option>
            {(membros ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
          <BotaoEnviar
            className={`${SECONDARY_BUTTON_CLASS} min-h-11`}
          >
            Salvar
          </BotaoEnviar>
        </form>
        <p className="mt-0.5 text-[11px] text-ink-muted">
          Só quem criou ou o responsável enxerga o formulário completo desta proposta.
        </p>
        {p.status === "assinado" && (
          <div className="mt-3">
            <a
              href={`/propostas/${p.id}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-md border border-border px-4 py-2 text-sm font-medium text-ink hover:bg-background"
            >
              Baixar PDF da proposta assinada
            </a>
          </div>
        )}
      </div>

      <div className={`${CARD_CLASS} v08-card v08-ouro space-y-4 p-4 sm:p-5`}>
        <h2 className="text-sm font-semibold text-ink">Como deseja encaminhar esta proposta?</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border p-4">
            <p className="mb-1 text-sm font-semibold text-ink">Assinatura pelo VITRAL</p>
            <p className="mb-3 text-xs text-ink-muted">Copie o link para o cliente assinar eletronicamente no próprio sistema. O link de cada signatário está na seção Assinaturas.</p>
            <a href="#assinaturas-proposta" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline">
              Ver links de assinatura
            </a>
          </div>
          <div className="rounded-xl border border-border p-4">
            <p className="mb-1 text-sm font-semibold text-ink">Gerar PDF para enviar</p>
            <p className="mb-3 text-xs text-ink-muted">Baixe o documento para enviar por WhatsApp ou e-mail, sem registrar uma assinatura no VITRAL.</p>
            <a href={`/propostas/${p.id}/pdf`} target="_blank" rel="noopener noreferrer" className={`${SECONDARY_BUTTON_CLASS} inline-flex min-h-11 items-center px-4`}>
              {p.status === "assinado" ? "Baixar PDF assinado" : "Gerar PDF da proposta"}
            </a>
          </div>
        </div>
      </div>

      <div className={`${CARD_CLASS} v08-card v08-verde grid gap-4 p-5 sm:grid-cols-3 sm:p-7`}>
        <div>
          <p className="text-xs text-ink-muted">Valor total da proposta</p>
          <p className="text-sm font-medium text-ink">{brl(p.valor_total)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Validade</p>
          <p className="text-sm font-medium text-ink">
            {p.prazo_dias_validade ? `${p.prazo_dias_validade} dias úteis` : "—"}
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Código SAN</p>
          <p className="text-sm font-medium text-ink">{p.codigo_san || "—"}</p>
        </div>
      </div>

      <div className={`${CARD_CLASS} v08-card v08-marca p-4 sm:p-5`}>
        <h2 className="mb-3 text-sm font-semibold text-ink">Condições de pagamento</h2>
        {(condicoes ?? []).length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhuma condição informada.</p>
        ) : (
          <ul className="space-y-1.5 text-sm text-ink">
            {(condicoes ?? []).map((c, i) => (
              <li key={i} className="flex flex-wrap items-start justify-between gap-3 break-words">
                <span className="text-ink-muted">{c.descricao}</span>
                <span className="font-medium">{brl(c.valor)}</span>
              </li>
            ))}
          </ul>
        )}
        {p.observacoes && (
          <p className="mt-3 border-t border-border pt-3 text-sm text-ink-muted">
            {p.observacoes}
          </p>
        )}
      </div>

      <div className={`${CARD_CLASS} v08-card v08-marca p-4 sm:p-5`}>
        <h2 className="mb-2 text-base font-semibold text-ink">Como deseja enviar esta proposta?</h2>
        <p className="mb-4 text-sm text-ink-muted">
          Escolha entre a assinatura eletrônica pelo VITRAL ou o PDF para encaminhar ao cliente por conta própria.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {p.status === "pendente" && (
            <a href="#assinaturas-proposta"
              className="flex min-h-14 flex-col justify-center rounded-xl border border-brand bg-brand/5 px-4 py-3 text-sm font-semibold text-brand hover:bg-brand/10">
              Enviar para assinatura pelo VITRAL
              <span className="mt-1 text-xs font-normal text-ink-muted">
                Copie o link individual do signatário abaixo
              </span>
            </a>
          )}
          <a href={`/propostas/${p.id}/pdf`} target="_blank" rel="noopener noreferrer"
            className="flex min-h-14 flex-col justify-center rounded-xl border border-border px-4 py-3 text-sm font-semibold text-ink hover:bg-background">
            {p.status === "assinado" ? "Gerar PDF assinado" : "Gerar PDF para enviar ao cliente"}
            <span className="mt-1 text-xs font-normal text-ink-muted">
              {p.status === "assinado" ? "Documento com assinaturas registradas" : "Documento sem assinatura, para envio manual"}
            </span>
          </a>
        </div>
      </div>

      <div id="assinaturas-proposta" className={`${CARD_CLASS} v08-card v08-marca scroll-mt-6 p-5 sm:p-6`}>
        <h2 className="mb-3 text-sm font-semibold text-ink">Assinaturas pelo VITRAL</h2>
        <ul className="space-y-3">
          {(signatarios ?? []).map((s) => {
            const situacao = situacaoLink({
              assinadoEm: s.assinado_em,
              expiraEm: s.link_expira_em,
              revogadoEm: s.link_revogado_em,
              documentoAberto: p.status === "pendente",
            });
            return (
            <li key={s.id} className="rounded-lg border border-border/60 bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink">{s.nome_esperado}</p>
                {situacao === "valido" ? (
                  <span className="rounded-full border border-border-strong bg-surface px-2 py-0.5 text-xs font-medium text-ink-muted">
                    Pendente
                  </span>
                ) : (
                  <SeloSituacaoLink situacao={situacao} />
                )}
              </div>

              {s.assinado_em ? (
                <div className="mt-3">
                  <p className="text-xs text-ink-muted">
                    {s.nome_digitado} · assinado em{" "}
                    {new Date(s.assinado_em).toLocaleString("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                    })}
                    {s.ip_assinatura ? ` · IP ${s.ip_assinatura}` : ""}
                  </p>
                  {s.assinatura_imagem && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.assinatura_imagem}
                      alt={`Assinatura de ${s.nome_digitado}`}
                      className="mt-2 h-20 rounded border border-border bg-white"
                    />
                  )}
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {situacao === "valido" ? (
                    <>
                      <BotaoCopiarLink url={`${siteUrl}/assinar-proposta/${s.token}`} />
                      <a
                        href={`/assinar-proposta/${s.token}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline"
                      >
                        Abrir pra assinar agora →
                      </a>
                    </>
                  ) : (
                    <p className="w-full text-xs text-ink-muted">{EXPLICACAO_SITUACAO[situacao]}</p>
                  )}
                  {podeGerenciarLinks && (
                    <GerenciarLinkAssinatura
                      tipo="carta_proposta"
                      documentoId={p.id}
                      signatarioId={s.id}
                      nome={s.nome_esperado}
                      assinadoEm={s.assinado_em}
                      expiraEm={s.link_expira_em}
                      revogadoEm={s.link_revogado_em}
                      documentoAberto={p.status === "pendente"}
                    />
                  )}
                </div>
              )}
            </li>
            );
          })}
        </ul>
      </div>

      {p.status === "pendente" && (
        <form action={cancelarCartaProposta}>
          <input type="hidden" name="id" value={p.id} />
          <BotaoEnviar className="inline-flex min-h-11 items-center rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50">
            Cancelar esta proposta
          </BotaoEnviar>
        </form>
      )}

      <form action={apagarCartaProposta}>
        <input type="hidden" name="id" value={p.id} />
        <BotaoComConfirmacao
          mensagem="Apagar esta proposta? Essa ação não pode ser desfeita."
          className="inline-flex min-h-11 items-center rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
        >
          Apagar proposta
        </BotaoComConfirmacao>
      </form>
    </div>
  );
}
