import { PainelDetalheV08, IndicadoresDetalheV08 } from "@/components/detalhe-v08";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { INPUT_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { VoltarLink } from "@/components/voltar-link";
import { BotaoCopiarLink } from "@/components/botao-copiar-link";
import { BotaoCertificadoAutorizacao } from "@/components/botao-certificado-autorizacao";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import { obterSiteUrl } from "@/lib/site-url";
import { cancelarAutorizacao, salvarResponsavelAutorizacao } from "../actions";
import { apagarAutorizacao } from "../bulk-actions";
import { BotaoEnviar } from "@/components/botao-enviar";
import { GerenciarLinkAssinatura } from "@/components/gerenciar-link-assinatura";
import { SeloSituacaoLink } from "@/components/selo-situacao-link";
import { EXPLICACAO_SITUACAO, situacaoLink } from "@/lib/assinaturas/link";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";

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

export default async function AutorizacaoDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: autorizacao } = await supabase
    .from("autorizacoes_venda")
    .select(
      "*, imoveis ( endereco ), clientes!autorizacoes_venda_vendedor_id_fkey ( nome ), usuarios!autorizacoes_venda_criado_por_fkey ( nome ), responsavel:usuarios!autorizacoes_venda_responsavel_id_fkey ( id, nome )"
    )
    .eq("id", id)
    .single();

  if (!autorizacao) notFound();

  const a = autorizacao as unknown as {
    id: string;
    status: string;
    valor_imovel: number | null;
    comissao_percentual: number | null;
    prazo_dias: number | null;
    exclusividade: boolean;
    observacoes: string | null;
    foro: string;
    imoveis: { endereco: string } | null;
    clientes: { nome: string } | null;
    usuarios: { nome: string } | null;
    responsavel: { id: string; nome: string } | null;
  };

  const [{ data: membros }, { data: signatarios }, siteUrl, { usuario: logado }] = await Promise.all([
    supabase.from("usuarios").select("id, nome").eq("ativo", true).order("nome"),
    supabase
      .from("autorizacao_signatarios")
      .select("*")
      .eq("autorizacao_id", id)
      .order("ordem", { ascending: true }),
    obterSiteUrl(),
    getUsuarioAtual(),
  ]);
  const podeGerenciarLinks = !!logado?.ativo && GESTORES.includes(logado.nivel_acesso);

  return (
    <div className="mx-auto w-full min-w-0 space-y-4">
      <div className="v08-card v08-marca rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <VoltarLink href="/autorizacoes" label="Autorizações" />
        <CabecalhoPagina titulo={a.imoveis?.endereco ?? "Imóvel não informado"} descricao="Autorização de venda" acao={a.status === "pendente" ? <Link href={`/autorizacoes/${a.id}/editar`} className={SECONDARY_BUTTON_CLASS}>Editar autorização</Link> : undefined} />
        <span className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_COR[a.status]}`}>{STATUS_LABEL[a.status]}</span>
        <p className="mt-1 text-sm text-ink-muted">Proprietário: {a.clientes?.nome ?? "—"}</p>
        <p className="mt-0.5 text-xs text-ink-muted">Criado por: {a.usuarios?.nome ?? "—"}</p>
        {a.status === "assinado" && (
          <div className="mt-3">
            <BotaoCertificadoAutorizacao
              imovelEndereco={a.imoveis?.endereco ?? "—"}
              vendedorNome={a.clientes?.nome ?? "—"}
              valorImovel={a.valor_imovel}
              comissaoPercentual={a.comissao_percentual}
              prazoDias={a.prazo_dias}
              exclusividade={a.exclusividade}
              foro={a.foro}
              assinaturas={(signatarios ?? [])
                .filter((s) => s.assinado_em)
                .map((s) => ({
                  titulo: s.nome_esperado,
                  nome: s.nome_digitado ?? "",
                  assinaturaImagem: s.assinatura_imagem ?? "",
                  assinadoEm: s.assinado_em ?? "",
                  ip: s.ip_assinatura,
                }))}
            />
          </div>
        )}
      </div>

      <IndicadoresDetalheV08 itens={[
        { rotulo: "Valor do imóvel", valor: brl(a.valor_imovel), tom: "verde" },
        { rotulo: "Comissão", valor: a.comissao_percentual ? `${a.comissao_percentual}%` : "—", tom: "marca" },
        { rotulo: "Prazo", valor: <>{a.prazo_dias ? `${a.prazo_dias} dias` : "—"}{a.exclusividade ? " · exclusividade" : ""}</>, tom: "ouro" },
      ]} />
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <PainelDetalheV08 titulo={`Assinaturas (${(signatarios ?? []).filter(s => s.assinado_em).length} de ${(signatarios ?? []).length})`} tom="marca">
        <ul className="divide-y divide-border rounded-lg border border-border">
          {(signatarios ?? []).map((s) => {
            const situacao = situacaoLink({
              assinadoEm: s.assinado_em,
              expiraEm: s.link_expira_em,
              revogadoEm: s.link_revogado_em,
              documentoAberto: a.status === "pendente",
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
                      <BotaoCopiarLink url={`${siteUrl}/assinar/${s.token}`} />
                      <a
                        href={`/assinar/${s.token}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${SECONDARY_BUTTON_CLASS} min-h-11`}
                      >
                        Abrir pra assinar agora →
                      </a>
                    </>
                  ) : (
                    <p className="w-full text-xs text-ink-muted">{EXPLICACAO_SITUACAO[situacao]}</p>
                  )}
                  {podeGerenciarLinks && (
                    <GerenciarLinkAssinatura
                      tipo="autorizacao_venda"
                      documentoId={a.id}
                      signatarioId={s.id}
                      nome={s.nome_esperado}
                      assinadoEm={s.assinado_em}
                      expiraEm={s.link_expira_em}
                      revogadoEm={s.link_revogado_em}
                      documentoAberto={a.status === "pendente"}
                    />
                  )}
                </div>
              )}
            </li>
            );
          })}
        </ul>
      </PainelDetalheV08>
      <PainelDetalheV08 titulo="Responsável e acesso" tom="azul">
        <form action={salvarResponsavelAutorizacao} className="v08-form flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={a.id} />
          <label htmlFor="responsavel-autorizacao" className="w-full text-xs font-medium text-ink-muted">Responsável pela autorização</label>
          <select
            id="responsavel-autorizacao" name="responsavel_id"
            defaultValue={a.responsavel?.id ?? ""}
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
            className={`${PRIMARY_BUTTON_CLASS} min-h-11`}
          >
            Salvar
          </BotaoEnviar>
        </form>
        <p className="mt-0.5 text-[11px] text-ink-muted">
          Só quem criou ou o responsável enxerga o formulário completo desta autorização.
        </p>
      </PainelDetalheV08>
      </div>

      <PainelDetalheV08 titulo="Gerenciar documento" tom="rosa">
        <div className="flex flex-wrap items-center gap-2">
      {a.status === "pendente" && (
        <form action={cancelarAutorizacao}>
          <input type="hidden" name="id" value={a.id} />
          <BotaoEnviar
            className="inline-flex min-h-11 items-center rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-medium text-rose-700 hover:bg-rose-100"
          >
            Cancelar esta autorização
          </BotaoEnviar>
        </form>
      )}

      <form action={apagarAutorizacao}>
        <input type="hidden" name="id" value={a.id} />
        <BotaoComConfirmacao
          mensagem="Apagar esta autorização? Essa ação não pode ser desfeita."
          className="inline-flex min-h-11 items-center rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-medium text-rose-700 hover:bg-rose-100"
        >
          Apagar autorização
        </BotaoComConfirmacao>
      </form>
        </div>
      </PainelDetalheV08>
    </div>
  );
}
