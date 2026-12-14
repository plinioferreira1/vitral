import { PainelDetalheV08, IndicadoresDetalheV08 } from "@/components/detalhe-v08";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { INPUT_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VoltarLink } from "@/components/voltar-link";
import { BotaoCopiarLink } from "@/components/botao-copiar-link";
import { GerenciarLinkAssinatura } from "@/components/gerenciar-link-assinatura";
import { SeloSituacaoLink } from "@/components/selo-situacao-link";
import { EXPLICACAO_SITUACAO, situacaoLink } from "@/lib/assinaturas/link";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";
import { BotaoCertificadoVisita } from "@/components/botao-certificado-visita";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import { obterSiteUrl } from "@/lib/site-url";
import { cancelarTermoVisita, atualizarFeedbackVisita } from "../actions";
import { apagarTermoVisita } from "../bulk-actions";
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

const FEEDBACK_LABEL: Record<string, string> = {
  vai_fazer_proposta: "Gostou e vai fazer proposta",
  vai_voltar: "Gostou mas vai querer voltar no imóvel",
  vai_manter_consideracao: "Gostou e vai manter este imóvel nas suas considerações",
  nao_gostou_quer_outras: "Não gostou do imóvel e quer ver outras opções",
};

function brl(v: number | null): string {
  if (v === null) return "—";
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function TermoVisitaDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: termo } = await supabase
    .from("termos_visita")
    .select("*, imoveis ( endereco ), clientes ( nome, telefone, email ), corretores ( nome ), criador:usuarios!termos_visita_criado_por_fkey ( nome )")
    .eq("id", id)
    .single();

  if (!termo) notFound();

  const t = termo as unknown as {
    id: string;
    status: string;
    valor_imovel: number | null;
    codigo_imovel: string | null;
    imoveis_visitados: { descricao: string; codigo: string | null; valor: number | null }[] | null;
    hora_visita: string | null;
    cliente_cpf_informado: string | null;
    cliente_rg_informado: string | null;
    corretor_creci: string | null;
    corretor_creci_j: string | null;
    imobiliaria_parceira: string | null;
    data_visita: string;
    multa_percentual: number;
    nota: number | null;
    feedback: string | null;
    observacoes: string | null;
    token: string;
    nome_digitado: string | null;
    cliente_cpf: string | null;
    assinatura_imagem: string | null;
    assinado_em: string | null;
    ip_assinatura: string | null;
    link_expira_em: string | null;
    link_revogado_em: string | null;
    imoveis: { endereco: string } | null;
    clientes: { nome: string; telefone: string | null; email: string | null } | null;
    corretores: { nome: string } | null;
    criador: { nome: string } | null;
  };

  // Sem cadastro de corretor ligado à conta, mostra o nome de quem preencheu.
  const corretorNome = t.corretores?.nome ?? t.criador?.nome ?? null;
  const [siteUrl, { usuario: logado }] = await Promise.all([obterSiteUrl(), getUsuarioAtual()]);
  const podeGerenciarLinks = !!logado?.ativo && GESTORES.includes(logado.nivel_acesso);
  const situacao = situacaoLink({
    assinadoEm: t.assinado_em,
    expiraEm: t.link_expira_em,
    revogadoEm: t.link_revogado_em,
    documentoAberto: t.status === "pendente",
  });

  return (
    <div className="mx-auto w-full min-w-0 space-y-4">
      <div className="v08-card v08-marca rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <VoltarLink href="/termos-visita" label="Termos de Visita" />
        <CabecalhoPagina titulo={t.imoveis?.endereco ?? "Imóvel não informado"} descricao="Termo de visita"  />
        <span className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_COR[t.status]}`}>{STATUS_LABEL[t.status]}</span>
        <p className="mt-1 text-sm text-ink-muted">Cliente: {t.clientes?.nome ?? "—"}</p>
        {t.status === "assinado" && t.assinado_em && (
          <div className="mt-3">
            <BotaoCertificadoVisita
              imovelEndereco={t.imoveis?.endereco ?? "—"}
              clienteNome={t.clientes?.nome ?? "—"}
              valorImovel={t.valor_imovel}
              corretorNome={corretorNome}
              multaPercentual={t.multa_percentual}
              assinatura={{
                titulo: "Cliente",
                nome: t.nome_digitado ?? "",
                documento: t.cliente_cpf ?? undefined,
                assinaturaImagem: t.assinatura_imagem ?? "",
                assinadoEm: t.assinado_em,
                ip: t.ip_assinatura,
              }}
            />
          </div>
        )}
      </div>

      <IndicadoresDetalheV08 itens={[
        { rotulo: "Valor do imóvel", valor: brl(t.valor_imovel), tom: "verde" },
        { rotulo: "Data da visita", valor: new Date(t.data_visita + "T00:00:00").toLocaleDateString("pt-BR"), tom: "ouro" },
        { rotulo: "Corretor", valor: corretorNome ?? "—", tom: "azul" },
      ]} />
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
      <PainelDetalheV08 titulo="Ficha da visita · Sacra Netimóveis" tom="azul">
        <div className="overflow-x-auto"><table className="w-full min-w-[24rem] text-sm">
          <thead><tr className="border-b border-border text-left text-ink-muted"><th className="py-2">Imóvel visitado</th><th className="px-3">Código</th><th className="pl-3">Valor</th></tr></thead>
          <tbody>{(t.imoveis_visitados?.length ? t.imoveis_visitados : [{ descricao: t.imoveis?.endereco ?? "—", codigo: t.codigo_imovel, valor: t.valor_imovel }]).map((item, i) => (
            <tr key={i} className="border-b border-border/60"><td className="py-3 pr-3 break-words">{String.fromCharCode(97+i)}. {item.descricao}</td><td className="px-3">{item.codigo ?? "—"}</td><td className="pl-3 tabular-nums">{brl(item.valor)}</td></tr>
          ))}</tbody>
        </table></div>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <p><b>Cliente:</b> {t.clientes?.nome ?? "—"}</p><p><b>CPF:</b> {t.cliente_cpf_informado ?? t.cliente_cpf ?? "—"}</p>
          <p><b>RG:</b> {t.cliente_rg_informado ?? "—"}</p><p><b>Telefone:</b> {t.clientes?.telefone ?? "—"}</p>
          <p><b>E-mail:</b> {t.clientes?.email ?? "—"}</p><p><b>Hora:</b> {t.hora_visita ?? "—"}</p>
          <p><b>Corretor:</b> {corretorNome ?? "—"}</p><p><b>CRECI:</b> {t.corretor_creci ?? "—"}</p>
          <p><b>CRECI J.:</b> {t.corretor_creci_j ?? "—"}</p><p><b>Imobiliária:</b> {t.imobiliaria_parceira ?? "—"}</p>
        </div>
        <div className="border-t border-border pt-3 text-sm"><b>Feedback:</b> {t.feedback ? FEEDBACK_LABEL[t.feedback] : "Não informado"} · <b>Nota:</b> {t.nota ?? "—"}/10</div>
        <p className="text-sm"><b>Observações:</b> {t.observacoes || "—"}</p>
      </PainelDetalheV08>

      </div>
      <div className="min-w-0 space-y-4">
      <PainelDetalheV08 titulo="Assinatura" tom="marca">
        {t.assinado_em ? (
          <div>
            <p className="text-xs text-ink-muted">
              {t.nome_digitado}
              {t.cliente_cpf ? ` · CPF ${t.cliente_cpf}` : ""} · assinado em{" "}
              {new Date(t.assinado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
              {t.ip_assinatura ? ` · IP ${t.ip_assinatura}` : ""}
            </p>
            {t.assinatura_imagem && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={t.assinatura_imagem}
                alt={`Assinatura de ${t.nome_digitado}`}
                className="mt-2 h-20 rounded border border-border bg-white"
              />
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            {situacao === "valido" ? (
              <>
                <BotaoCopiarLink url={`${siteUrl}/visita/${t.token}`} />
                <a
                  href={`/visita/${t.token}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${SECONDARY_BUTTON_CLASS} min-h-11`}
                >
                  Abrir pra assinar agora →
                </a>
              </>
            ) : (
              <div className="w-full space-y-1">
                <SeloSituacaoLink situacao={situacao} />
                <p className="text-xs text-ink-muted">{EXPLICACAO_SITUACAO[situacao]}</p>
              </div>
            )}
            {podeGerenciarLinks && (
              <GerenciarLinkAssinatura
                tipo="termo_visita"
                documentoId={t.id}
                signatarioId={t.id}
                nome={t.clientes?.nome ?? "Cliente"}
                assinadoEm={t.assinado_em}
                expiraEm={t.link_expira_em}
                revogadoEm={t.link_revogado_em}
                documentoAberto={t.status === "pendente"}
              />
            )}
          </div>
        )}
      </PainelDetalheV08>
      <PainelDetalheV08 titulo="Feedback da visita" tom="ouro">
        <form action={atualizarFeedbackVisita} className="v08-form space-y-3">
          <input type="hidden" name="id" value={t.id} />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink" htmlFor="nota">Nota (0 a 10)</label>
            <input
              id="nota" name="nota"
              type="number"
              min={0}
              max={10}
              defaultValue={t.nota ?? undefined}
              className={`${INPUT_CLASS} min-h-11 max-w-32 text-base sm:text-sm`}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink" htmlFor="feedback">Impressão</label>
            <select
              id="feedback" name="feedback"
              defaultValue={t.feedback ?? ""}
              className={`${INPUT_CLASS} min-h-11 text-base sm:text-sm`}
            >
              <option value="">Não informado</option>
              {Object.entries(FEEDBACK_LABEL).map(([valor, label]) => (
                <option key={valor} value={valor}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink" htmlFor="observacoes">Observações</label>
            <textarea
              id="observacoes" name="observacoes"
              rows={3}
              defaultValue={t.observacoes ?? ""}
              className={`${INPUT_CLASS} min-h-11 text-base sm:text-sm`}
            />
          </div>
          <BotaoEnviar
            className={`${PRIMARY_BUTTON_CLASS} min-h-11`}
          >
            Salvar feedback
          </BotaoEnviar>
        </form>
      </PainelDetalheV08>
      </div>
      </div>

      <PainelDetalheV08 titulo="Gerenciar documento" tom="rosa">
        <div className="flex flex-wrap items-center gap-2">
      {t.status === "pendente" && (
        <form action={cancelarTermoVisita}>
          <input type="hidden" name="id" value={t.id} />
          <BotaoEnviar className="inline-flex min-h-11 items-center rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-medium text-rose-700 hover:bg-rose-100">
            Cancelar este termo
          </BotaoEnviar>
        </form>
      )}

      <form action={apagarTermoVisita}>
        <input type="hidden" name="id" value={t.id} />
        <BotaoComConfirmacao
          mensagem="Apagar este termo de visita? Essa ação não pode ser desfeita."
          className="inline-flex min-h-11 items-center rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-medium text-rose-700 hover:bg-rose-100"
        >
          Apagar termo
        </BotaoComConfirmacao>
      </form>
        </div>
      </PainelDetalheV08>
    </div>
  );
}
