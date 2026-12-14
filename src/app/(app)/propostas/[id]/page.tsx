import { PainelDetalheV08, IndicadoresDetalheV08 } from "@/components/detalhe-v08";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { INPUT_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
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
      <div className="v08-card v08-marca rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <VoltarLink href="/propostas" label="Cartas Proposta" />
        <CabecalhoPagina titulo={p.imoveis?.endereco ?? "Imóvel não informado"} descricao="Carta proposta" acao={p.status === "pendente" ? <Link href={`/propostas/${p.id}/editar`} className={SECONDARY_BUTTON_CLASS}>Editar proposta</Link> : undefined} />
        <span className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_COR[p.status]}`}>{STATUS_LABEL[p.status]}</span>
        <p className="mt-1 text-sm text-ink-muted">Proponente: {p.clientes?.nome ?? "—"}</p>
        <p className="mt-0.5 text-xs text-ink-muted">Criado por: {p.usuarios?.nome ?? "—"}</p>
      </div>

      <IndicadoresDetalheV08 itens={[
        { rotulo: "Valor total da proposta", valor: brl(p.valor_total), tom: "verde" },
        { rotulo: "Validade", valor: p.prazo_dias_validade ? `${p.prazo_dias_validade} dias úteis` : "—", tom: "ouro" },
        { rotulo: "Código SAN", valor: p.codigo_san || "—", tom: "azul" },
      ]} />

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
      <PainelDetalheV08 titulo="Condições de pagamento" tom="verde">
        {(condicoes ?? []).length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhuma condição informada.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border text-sm text-ink">
            {(condicoes ?? []).map((c, i) => (
              <li key={i} className="flex flex-wrap items-start justify-between gap-3 break-words px-3 py-3">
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
      </PainelDetalheV08>
      <PainelDetalheV08 id="assinaturas-proposta" titulo={`Assinaturas pelo VITRAL (${(signatarios ?? []).filter(s => s.assinado_em).length} de ${(signatarios ?? []).length})`} tom="marca">
        <ul className="divide-y divide-border rounded-lg border border-border">
          {(signatarios ?? []).map((s) => {
            const situacao = situacaoLink({
              assinadoEm: s.assinado_em,
              expiraEm: s.link_expira_em,
              revogadoEm: s.link_revogado_em,
              documentoAberto: p.status === "pendente",
            });
            return (
            <li key={s.id} className="min-w-0 p-4">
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
      </PainelDetalheV08>
      </div>
      <div className="min-w-0 space-y-4">
      <PainelDetalheV08 titulo="Enviar proposta" tom="ouro">
        {p.status === "pendente" && <a href="#assinaturas-proposta" className="flex min-h-14 flex-col justify-center rounded-lg border border-brand/30 bg-brand/5 px-4 py-3 text-sm font-semibold text-brand hover:bg-brand/10">
          Enviar para assinatura pelo VITRAL
          <span className="mt-1 text-xs font-normal text-ink-muted">Copie o link individual do signatário.</span>
        </a>}
        <a href={`/propostas/${p.id}/pdf`} target="_blank" rel="noopener noreferrer" className="flex min-h-14 flex-col justify-center rounded-lg border border-border px-4 py-3 text-sm font-semibold text-ink hover:bg-background">
          {p.status === "assinado" ? "Baixar PDF assinado" : "Gerar PDF para enviar ao cliente"}
          <span className="mt-1 text-xs font-normal text-ink-muted">{p.status === "assinado" ? "Documento com assinaturas registradas" : "Documento para envio manual por WhatsApp ou e-mail"}</span>
        </a>
      </PainelDetalheV08>
      <PainelDetalheV08 titulo="Responsável e acesso" tom="azul">
        <form action={salvarResponsavelCartaProposta} className="v08-form flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={p.id} />
          <label htmlFor="responsavel-proposta" className="w-full text-xs font-medium text-ink-muted">Responsável pela proposta</label>
          <select
            id="responsavel-proposta" name="responsavel_id"
            defaultValue={p.responsavel?.id ?? ""}
            className={`${INPUT_CLASS} min-h-11 min-w-0 flex-1 basis-48 text-base sm:text-sm`}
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
      </PainelDetalheV08>
      </div>
      </div>

      <PainelDetalheV08 titulo="Gerenciar documento" tom="rosa">
        <div className="flex flex-wrap items-center gap-2">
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
      </PainelDetalheV08>
    </div>
  );
}
