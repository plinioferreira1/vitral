import { campo, moeda } from "@/lib/locacao/operacao";
import Link from "next/link";
import { SenhaPortal } from "@/components/locacao/senha-portal";
import { contextoSenhaPortal, situacaoSenhaPortal } from "@/lib/locacao/senha-portal-servidor";
import { AbasContrato } from "./abas-contrato";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  TIPO_CONTA_LABEL,
  RESPONSAVEL_PAGAMENTO_LABEL,
  type TipoContaLocacao,
  type StatusContaLocacao,
  type ResponsavelPagamentoLocacao,
  type RescisaoEtapa,
  type RescisaoChecklistItem,
} from "@/lib/types";
import {
  alternarStatusConta,
  atualizarDetalhesConta,
  atualizarContrato,
  encerrarContrato,
  reativarContrato,
} from "./actions";
import {
  iniciarRescisao,
  cancelarRescisao,
  alternarChecklistItemRescisao,
  concluirEtapaRescisao,
  reabrirEtapaRescisao,
} from "./rescisao-actions";
import { SucessoBanner } from "@/components/banners";
import { VoltarLink } from "@/components/voltar-link";
import { CampoMoeda } from "@/components/campo-moeda";
import { hojeISO } from "@/lib/data-br";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import { apagarContrato } from "../bulk-actions";
import { CabecalhoSecao } from "@/components/cabecalho-secao";
import { CheckCircle2, Clock, AlertTriangle, FileWarning, FileText, Calendar, ChevronDown, ChevronRight, Users, Building2, ShieldCheck, CircleDollarSign, CalendarClock } from "lucide-react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { CARD_CLASS, INPUT_CLASS, PRIMARY_BUTTON_CLASS } from "@/components/ui/styles";
import { CartaoIndicador } from "@/components/cartao-indicador";
import { BotaoEnviar } from "@/components/botao-enviar";
import { SecaoCondominio } from "../debitos/_componentes/secao-condominio";
import { DocumentosContrato } from "@/components/locacao/documentos-contrato";
import { CampoGarantia } from "@/components/locacao/campo-garantia";
import { EmailsContrato } from "@/components/locacao/emails-contrato";

const MESES = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

const TIPOS: TipoContaLocacao[] = ["iptu", "condominio"];

type EstadoVisual = "pago" | "em_dia" | "vencido" | "nao_aplicavel";

const ESTADO_CHECKBOX: Record<EstadoVisual, string> = {
  pago: "border-emerald-500 bg-emerald-500 text-white",
  em_dia: "border-amber-400 border-2 bg-surface text-amber-400",
  vencido: "border-rose-500 border-2 bg-surface text-rose-500",
  nao_aplicavel: "border-border-strong border-2 bg-surface text-transparent",
};

function IconeContaCheck() {
  return (
    <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
      <path
        d="M2 6.5L4.5 9L10 3"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * "Pendente" sozinho não conta a história certa: se ainda não
 * venceu, não é pra parecer um alarme. Só vira "vencido" (vermelho)
 * quando o dia do vencimento já passou.
 */
function calcularEstadoVisual(
  status: StatusContaLocacao,
  vencimento: string | null | undefined
): EstadoVisual {
  if (status !== "pendente") return status;
  if (!vencimento) return "em_dia";
  const hoje = hojeISO();
  return vencimento < hoje ? "vencido" : "em_dia";
}

const formatarCentavosBR = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function ContratoLocacaoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ano?: string; salvo?: string }>;
}) {
  const { id } = await params;
  const { ano: anoParam, salvo } = await searchParams;
  const ano = Number(anoParam) || Number(hojeISO().slice(0, 4));

  const supabase = await createClient();

  const inicioAno = `${ano}-01-01`;
  const fimAno = `${ano}-12-01`;

  // senha do portal: só quem edita a Locação sabe se existe (o conteúdo só vem ao clicar)
  const senhaPortalPromessa = contextoSenhaPortal(id).then((c) => (c ? situacaoSenhaPortal(id) : null));

  // Contrato, rescisão em andamento e contas do ano dependem só do id —
  // vão juntos ao banco, em vez de um esperar o outro.
  const [{ data: contrato }, { data: rescisaoAtiva, error: erroRescisao }, { data: contasRaw, error: erroContas }, { data: veEmails }, {data: canceladas}, {data: categoriaLocacao}, {data: editaLocacao}] = await Promise.all([
    supabase
      .from("contratos_locacao")
      .select(
        `*, imoveis ( endereco, cep ),
         locador:clientes!contratos_locacao_locador_id_fkey ( nome, telefone, email ),
         locatario:clientes!contratos_locacao_locatario_id_fkey ( nome, telefone, email )`
      )
      .eq("id", id)
      .single(),
    supabase
      .from("rescisoes_locacao")
      .select("*")
      .eq("contrato_id", id)
      .eq("status", "em_andamento")
      .maybeSingle(),
    supabase
      .from("contas_locacao")
      .select("*")
      .eq("contrato_id", id)
      .gte("competencia", inicioAno)
      .lte("competencia", fimAno),
    supabase.rpc("debitos_pode_ver"),
    supabase.from("rescisoes_locacao").select("id,data_aviso,cancelada_em,motivo_cancelamento").eq("contrato_id",id).eq("status","cancelada").order("cancelada_em",{ascending:false}),
    supabase.rpc("usuario_tem_categoria",{p_categoria:"locacao"}),
    supabase.rpc("usuario_pode_editar"),
  ]);

  if (!contrato) notFound();
  const senhaPortal = await senhaPortalPromessa;

  type Contrato = typeof contrato & {
    imoveis: { endereco: string; cep: string | null } | null;
    locador: { nome: string; telefone: string | null; email: string | null } | null;
    locatario: { nome: string; telefone: string | null; email: string | null } | null;
  };
  const c = contrato as unknown as Contrato;
  const historico = await supabase.from("locacao_operacoes")
    .select("id,referencia,dados").eq("tenant_id",c.tenant_id).eq("contrato_id",id)
    .eq("tipo","reajuste").eq("estado","concluido").order("referencia",{ascending:false});
  const dataContratoBR = (valor:string|null)=>valor?valor.split("-").reverse().join("/"):"—";
  const valorContratoBR=(valor:number|null)=>valor===null?"—":Number(valor).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const locatariosAdicionais = Array.isArray(c.locatarios_adicionais)
    ? c.locatarios_adicionais.map(p=>(p && typeof p==="object" && !Array.isArray(p) && typeof p.nome==="string")?p.nome:"").filter(Boolean)
    : [];

  const RESPONSAVEL_POR_TIPO: Record<TipoContaLocacao, ResponsavelPagamentoLocacao | null> = {
    iptu: c.responsavel_iptu,
    condominio: c.responsavel_condominio,
    agua: c.responsavel_agua,
    luz: c.responsavel_luz,
    gas: c.responsavel_gas,
  };

  let rescisaoEtapas: RescisaoEtapa[] = [];
  let rescisaoChecklist: RescisaoChecklistItem[] = [];
  if (rescisaoAtiva) {
    const { data: etapasData } = await supabase
      .from("rescisao_etapas")
      .select("*")
      .eq("rescisao_id", rescisaoAtiva.id)
      .order("ordem", { ascending: true });
    rescisaoEtapas = (etapasData ?? []) as RescisaoEtapa[]; // status é texto livre no banco

    const etapaIdsRescisao = rescisaoEtapas.map((e) => e.id);
    if (etapaIdsRescisao.length > 0) {
      const { data: checklistData } = await supabase
        .from("rescisao_checklist_itens")
        .select("*")
        .in("etapa_id", etapaIdsRescisao)
        .order("ordem", { ascending: true });
      rescisaoChecklist = checklistData ?? [];
    }
  }

  const contasPorChave = new Map((contasRaw ?? []).map((cc) => [`${cc.tipo}-${cc.competencia}`, cc]));

  const contasComDados = (contasRaw ?? []).filter((cc) => cc.status !== "nao_aplicavel");


  const vencidas = contasComDados.filter(cc => calcularEstadoVisual(cc.status as StatusContaLocacao, cc.vencimento) === "vencido").length;
  const pendentes = contasComDados.filter(cc => calcularEstadoVisual(cc.status as StatusContaLocacao, cc.vencimento) === "em_dia").length;
  const pagas = contasComDados.filter(cc => cc.status === "pago").length;
  const etapaAtual = rescisaoEtapas.find(e => e.status !== "concluida");
  const etapasConcluidas = rescisaoEtapas.filter(e => e.status === "concluida").length;
  const vigenciaExpirada = c.ativo && !c.prazo_indeterminado && !!c.vigencia_fim && c.vigencia_fim < hojeISO();

  return (
    <div className="w-full min-w-0 space-y-3">
      <VoltarLink href="/locacao?aba=contratos" label="Carteira de locação" />
      <SucessoBanner mostrar={salvo === "1"} texto="Contrato salvo com sucesso." />
      <CabecalhoPagina destaque titulo={c.imoveis?.endereco ?? c.numero ?? "Sem imóvel definido"} descricao={`Contrato ${c.numero}`} acao={
        <div className="flex flex-wrap items-center gap-2">
          {rescisaoAtiva && <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Em rescisão</span>}
          <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${c.ativo ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-stone-200 bg-stone-100 text-stone-600"}`}>
            {c.ativo ? "Ativo" : `Encerrado${c.data_encerramento ? " em " + dataContratoBR(c.data_encerramento) : ""}`}
          </span>
        </div>
      } />
      <AbasContrato key={id} veEmails={veEmails === true} paineis={{
        resumo: <section id="resumo-contrato" className="scroll-mt-20 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <ResumoContratoCampo titulo="Aluguel mensal" valor={valorContratoBR(c.aluguel_valor)} detalhe={c.desconto_pontualidade !== null ? `Desconto de pontualidade: ${valorContratoBR(c.desconto_pontualidade)}` : undefined} cor="border-t-emerald-600" icon={<CircleDollarSign size={19} className="text-emerald-700" />} />
            <ResumoContratoCampo titulo="Vigência" valor={c.prazo_indeterminado?"Prazo indeterminado":dataContratoBR(c.vigencia_fim)} detalhe={c.vigencia_inicio ? `Desde ${dataContratoBR(c.vigencia_inicio)}` : "Início não informado"} cor={vigenciaExpirada ? "border-t-rose-600" : "border-t-amber-600"} icon={<Calendar size={19} className={vigenciaExpirada ? "text-rose-700" : "text-amber-700"} />} />
            <ResumoContratoCampo titulo="Garantia" valor={c.garantia_locaticia || "Não cadastrada"} detalhe={c.garantia_locaticia === "Caução" ? (c.caucao_valor_centavos !== null ? formatarCentavosBR(c.caucao_valor_centavos) : "Valor não informado") : undefined} cor="border-t-sky-600" icon={<ShieldCheck size={19} className="text-sky-700" />} />
            <ResumoContratoCampo titulo="Vencimento mensal" valor={c.aluguel_dia_vencimento ? `Dia ${c.aluguel_dia_vencimento}` : "Não informado"} detalhe={c.primeiro_aluguel_vencimento ? `Primeiro: ${dataContratoBR(c.primeiro_aluguel_vencimento)}` : undefined} cor="border-t-brand" icon={<CalendarClock size={19} className="text-brand" />} />
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-2">
            <div className="min-w-0 space-y-4">
              <section className={CARD_CLASS + " overflow-hidden border-t-[3px] border-t-sky-600"}>
                <div className="flex items-center justify-between gap-2 border-b border-border bg-background/50 px-4 py-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-ink"><Users size={18} className="text-sky-700" /> Partes do contrato</h2>
                  <a href="#dados-contrato" className="inline-flex min-h-11 items-center text-xs font-semibold text-brand hover:underline">Editar dados <ChevronRight size={14} /></a>
                </div>
                <div className="grid gap-4 p-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink-muted">Locador (proprietário)</p>
                    <p className="mt-1 break-words text-sm font-semibold text-ink">{c.locador?.nome ?? "Não informado"}</p>
                    {c.locador?.telefone && <p className="mt-1 break-words text-xs text-ink-muted">{c.locador.telefone}</p>}
                    {c.locador?.email && <p className="break-all text-xs text-ink-muted">{c.locador.email}</p>}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink-muted">Locatário (inquilino)</p>
                    <p className="mt-1 break-words text-sm font-semibold text-ink">{c.locatario?.nome ?? "Não informado"}</p>
                    {c.locatario?.telefone && <p className="mt-1 break-words text-xs text-ink-muted">{c.locatario.telefone}</p>}
                    {c.locatario?.email && <p className="break-all text-xs text-ink-muted">{c.locatario.email}</p>}
                    {locatariosAdicionais.length > 0 && <p className="mt-2 break-words text-xs text-ink-muted">Outros locatários: {locatariosAdicionais.join(", ")}</p>}
                  </div>
                </div>
              </section>
              <section className={CARD_CLASS + " overflow-hidden border-t-[3px] border-t-brand"}>
                <div className="flex items-center justify-between gap-2 border-b border-border bg-background/50 px-4 py-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-ink"><Building2 size={18} className="text-brand" /> Imóvel e identificação</h2>
                  <a href="#dados-contrato" className="inline-flex min-h-11 items-center text-xs font-semibold text-brand hover:underline">Conferir <ChevronRight size={14} /></a>
                </div>
                <dl className="grid gap-3 p-4 sm:grid-cols-2">
                  <div><dt className="text-xs text-ink-muted">Condomínio / unidade</dt><dd className="mt-1 break-words text-sm font-medium text-ink">{[c.condominio_nome, c.condominio_bloco && `Bloco ${c.condominio_bloco}`, c.condominio_unidade && `Unidade ${c.condominio_unidade}`].filter(Boolean).join(" · ") || "Não informada"}</dd></div>
                  <div><dt className="text-xs text-ink-muted">Inscrição IPTU/TLP</dt><dd className="mt-1 break-words text-sm font-medium text-ink">{c.iptu_inscricao ?? "Não informada"}</dd></div>
                  <div><dt className="text-xs text-ink-muted">CEP</dt><dd className="mt-1 text-sm font-medium text-ink">{c.imoveis?.cep || "Não confirmado"}</dd>{!c.imoveis?.cep && <p className="mt-1 text-xs text-amber-700">Conferir antes de solicitar débitos.</p>}</div>
                  <div><dt className="text-xs text-ink-muted">Emite NF</dt><dd className="mt-1 text-sm font-medium text-ink">{c.emite_nf ? "Sim" : "Não"}</dd></div>
                </dl>
              </section>
            </div>

            <div className="min-w-0 space-y-4">
              <section className={CARD_CLASS + " overflow-hidden border-t-[3px] " + (vencidas > 0 || vigenciaExpirada ? "border-t-rose-600" : "border-t-amber-600")}>
                <div className="flex items-center gap-2 border-b border-border bg-background/50 px-4 py-3">
                  <AlertTriangle size={18} className={vencidas > 0 || vigenciaExpirada ? "text-rose-700" : "text-amber-700"} />
                  <h2 className="text-sm font-bold text-ink">Acompanhamento</h2>
                </div>
                <div className="divide-y divide-border">
                  <LinhaAcompanhamento href="#contas-contrato" titulo={`Encargos de ${ano}`} detalhe={erroContas ? "Não foi possível carregar as contas." : contasComDados.length === 0 ? "Nenhuma conta cadastrada neste ano." : `${pagas} pagas · ${pendentes} pendentes sem atraso`} status={erroContas ? "Indisponível" : vencidas > 0 ? `${vencidas} vencida(s)` : undefined} perigo={vencidas > 0}/>
                  {vigenciaExpirada && <LinhaAcompanhamento href="#dados-contrato" titulo="Conferir vigência" detalhe={`Data final cadastrada: ${dataContratoBR(c.vigencia_fim)}`} status="Data vencida" perigo />}
                  {(rescisaoAtiva || erroRescisao) && <LinhaAcompanhamento href="#rescisao-contrato" titulo="Rescisão" detalhe={erroRescisao ? "Não foi possível conferir o processo." : etapaAtual?.nome ?? "Conferir etapas"} status={erroRescisao ? "Indisponível" : `${etapasConcluidas}/${rescisaoEtapas.length} etapas`} />}
                  <LinhaAcompanhamento href={"/locacao/operacao?aba=manutencao&contrato="+id} titulo="Manutenções" detalhe="Solicitações, orçamentos e execução" />
                  <LinhaAcompanhamento href={"/locacao/operacao?aba=ocorrencia&contrato="+id} titulo="Ocorrências" detalhe="Histórico e acompanhamento operacional" />
                  <LinhaAcompanhamento href="#documentos-contrato" titulo={veEmails === true ? "Documentos e e-mails" : "Documentos"} detalhe="Consultar arquivos e registros do contrato" />
                </div>
              </section>
              {c.observacoes && <section className={CARD_CLASS + " p-4"}>
                <h2 className="mb-2 text-sm font-semibold text-ink">Observações</h2>
                <p className="whitespace-pre-wrap break-words text-sm text-ink-muted">{c.observacoes}</p>
              </section>}
            </div>
          </div>
        </section>,
        encargos: <div id="contas-contrato" className="scroll-mt-20 space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumo das contas do ano">
        <CartaoIndicador compacto icon={Calendar} valor={erroContas ? "—" : contasComDados.length} label={`Contas em ${ano}`} />
        <CartaoIndicador compacto icon={CheckCircle2} valor={erroContas ? "—" : pagas} label="Pagas" tom="sucesso" />
        <CartaoIndicador compacto icon={AlertTriangle} valor={erroContas ? "—" : vencidas} label="Vencidas" tom="perigo" />
        <CartaoIndicador compacto icon={Clock} valor={erroContas ? "—" : pendentes} label="Pendentes sem atraso" tom="alerta" />
      </div>
      {erroContas && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Não foi possível carregar as contas deste ano. Atualize antes de alterar marcações.</p>}
      {/* Grid de contas */}
      <section>
        <CabecalhoSecao
          icon={Calendar}
          titulo={`Contas — ${ano}`}
          acao={
            <div className="flex gap-1 text-xs">
              <a
                href={`/locacao/${id}?ano=${ano - 1}#contas-contrato`}
                className="inline-flex min-h-11 items-center rounded-md border border-border px-3 py-1 text-ink-muted hover:bg-background"
              >
                ← {ano - 1}
              </a>
              <a
                href={`/locacao/${id}?ano=${ano + 1}#contas-contrato`}
                className="inline-flex min-h-11 items-center rounded-md border border-border px-3 py-1 text-ink-muted hover:bg-background"
              >
                {ano + 1} →
              </a>
            </div>
          }
        />

        <p className="mb-3 text-xs text-ink-muted">
          Toque em uma conta para marcar como paga ou desfazer a marcação. No celular, deslize a tabela para ver os demais meses.
        </p>

        <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-muted" aria-label="Legenda das contas">
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-emerald-500 bg-emerald-500" />Paga</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border-2 border-rose-500" />Vencida</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border-2 border-amber-400" />Pendente sem atraso</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border-2 border-border-strong" />Não aplicável</span>
        </div>
        {!erroContas && <div className="overflow-x-auto rounded-xl border border-border/60 bg-surface shadow-sm p-2">
          <table className="w-full min-w-[760px] border-separate" style={{ borderSpacing: "3px" }}>
            <thead>
              <tr className="text-ink-muted">
                <th className="sticky left-0 z-10 bg-surface px-2 py-1 text-left text-xs font-medium">Conta</th>
                {MESES.map((m) => (
                  <th key={m} className="min-w-11 py-1 text-center text-xs font-medium">
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIPOS.map((tipo) => {
                const responsavel = RESPONSAVEL_POR_TIPO[tipo];
                return (
                  <tr key={tipo}>
                    <td className="sticky left-0 z-10 min-w-28 bg-surface px-2 py-1 text-sm font-medium text-ink">
                      {TIPO_CONTA_LABEL[tipo]}
                      {responsavel && (
                        <span className="ml-1.5 rounded border border-border bg-background px-1 py-0.5 text-[9px] font-normal uppercase tracking-wide text-ink-muted">
                          {RESPONSAVEL_PAGAMENTO_LABEL[responsavel]}
                        </span>
                      )}
                    </td>
                    {MESES.map((_, mesIdx) => {
                      const competencia = `${ano}-${String(mesIdx + 1).padStart(2, "0")}-01`;
                      const conta = contasPorChave.get(`${tipo}-${competencia}`);
                      const status = (conta?.status ?? "nao_aplicavel") as StatusContaLocacao;
                      const estado = calcularEstadoVisual(status, conta?.vencimento);
                      return (
                        <td key={mesIdx} className="p-0 text-center">
                          <form action={alternarStatusConta}>
                            <input type="hidden" name="contrato_id" value={id} />
                            <input type="hidden" name="tipo" value={tipo} />
                            <input type="hidden" name="competencia" value={competencia} />
                            <input type="hidden" name="status_atual" value={status} />
                            {conta && <input type="hidden" name="conta_id" value={conta.id} />}
                            <BotaoEnviar
                              title={`${TIPO_CONTA_LABEL[tipo]} — ${MESES[mesIdx]}/${ano}${
                                estado === "em_dia" ? " (em dia)" : estado === "vencido" ? " (vencido)" : ""
                              }`}
                              className="flex min-h-11 w-full items-center justify-center rounded-md transition hover:bg-background active:scale-95"
                            >
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-[5px] transition-colors ${ESTADO_CHECKBOX[estado]}`}
                              >
                                {estado === "pago" && <IconeContaCheck />}
                              </span>
                            </BotaoEnviar>
                          </form>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>}
        {c.ativo && <Link href={`/locacao/multa-juros?contrato=${c.id}`} className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand hover:underline">Calcular multa e juros por atraso <ChevronRight size={15} /></Link>}
      </section>

      {/* Detalhes editáveis (valor/vencimento) das contas com status definido */}
      {contasComDados.length > 0 && (
        <details className="group rounded-xl border border-border/60 bg-surface shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-semibold text-ink">
            Valores e vencimentos
            <span className="text-xs font-normal text-ink-muted group-open:hidden">
              mostrar ({contasComDados.length})
            </span>
            <span className="hidden text-xs font-normal text-ink-muted group-open:inline">ocultar</span>
          </summary>
          <div className="overflow-x-auto border-t border-border">
            <table className="block w-full text-sm md:table">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-background text-left text-xs text-ink-muted">
                  <th className="px-4 py-2.5 font-medium">Conta</th>
                  <th className="px-4 py-2.5 font-medium">Mês</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Valor e vencimento</th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-border md:table-row-group">
                {contasComDados
                  .sort((a, b) => a.competencia.localeCompare(b.competencia))
                  .map((cc) => (
                    <tr key={cc.id} className="grid grid-cols-2 gap-1 p-3 md:table-row md:p-0">
                      <td className="px-4 py-2 text-ink">{TIPO_CONTA_LABEL[cc.tipo as TipoContaLocacao]}</td>
                      <td className="px-4 py-2 text-ink-muted">
                        {new Date(cc.competencia + "T00:00:00").toLocaleDateString("pt-BR", {
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="col-span-2 px-4 py-2">
                        {(() => {
                          const estado = calcularEstadoVisual(
                            cc.status as StatusContaLocacao,
                            cc.vencimento
                          );
                          const texto =
                            estado === "pago" ? "Pago" : estado === "vencido" ? "Vencido" : "Pendente sem atraso";
                          const cor =
                            estado === "pago"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : estado === "vencido"
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-amber-200 bg-amber-50 text-amber-700";
                          return (
                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${cor}`}>
                              {texto}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="col-span-2 px-4 py-2">
                        <form action={atualizarDetalhesConta} className="flex flex-wrap items-center gap-2">
                          <input type="hidden" name="conta_id" value={cc.id} />
                          <input type="hidden" name="contrato_id" value={id} />
                          <label htmlFor={`conta-valor-${cc.id}`} className="sr-only">Valor da conta</label>
                          <CampoMoeda
                            id={`conta-valor-${cc.id}`} name="valor"
                            defaultValue={cc.valor ?? undefined}
                            className={`${INPUT_CLASS} min-h-11 !w-28 !text-base md:!text-sm`}
                          />
                          <input
                            aria-label="Vencimento da conta" name="vencimento"
                            type="date"
                            defaultValue={cc.vencimento ?? ""}
                            className={`${INPUT_CLASS} min-h-11 min-w-0 !w-auto !text-base md:!text-sm`}
                          />
                          <BotaoEnviar
                            className="min-h-11 rounded-lg border border-border px-3 py-2 text-sm text-ink-muted hover:bg-background"
                          >
                            Salvar
                          </BotaoEnviar>
                        </form>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      <section id="condominio-contrato" className="scroll-mt-20"><SecaoCondominio contratoId={id} /></section>

        </div>,
        documentos: <div id="documentos-contrato" className="scroll-mt-20 space-y-4">
          {c.documento_origem_url?.startsWith("https://drive.google.com/") && <a href={c.documento_origem_url} target="_blank" rel="noopener noreferrer" className={CARD_CLASS + " flex min-h-14 items-center gap-3 px-4 py-3 text-sm font-semibold text-brand hover:bg-background"}><FileText size={18}/> <span className="flex-1">Conferir contrato original no Drive</span><ChevronRight size={16}/></a>}
      <section><DocumentosContrato contratoId={id} /></section>

      {veEmails === true && <section id="emails-contrato" className="scroll-mt-20"><EmailsContrato contratoId={id} /></section>}


        </div>,
        dados: <div className="space-y-4">
      <details className="rounded-xl border border-border bg-surface p-4">
        <summary className="cursor-pointer text-sm font-semibold">Histórico de reajustes {historico.data && "("+historico.data.length+")"}</summary>
        {historico.error?<p role="alert">Não foi possível consultar os reajustes.</p>:!historico.data.length?<p className="mt-2 text-sm text-ink-muted">Nenhum reajuste registrado.</p>:historico.data.map(r=>
          <Link key={r.id} href={"/locacao/operacao?aba=reajuste&id="+r.id} className="mt-2 flex flex-wrap justify-between gap-2 border-t border-border pt-2 text-sm hover:text-brand">
            <strong>{dataContratoBR(r.referencia)}</strong>
            {campo(r.dados,"aplicado")==="sim"?<span>{moeda(Number(campo(r.dados,"base_centavos")))} → {moeda(Number(campo(r.dados,"novo_centavos")))}</span>:<span>Reajustado sem valores informados</span>}
          </Link>)}
      </details>
      {/* Dados do contrato */}
      <section id="dados-contrato" className="scroll-mt-20">
        <CabecalhoSecao icon={FileText} titulo="Dados do contrato" />
        <form action={atualizarContrato} className="space-y-4 rounded-xl border border-border/60 border-t-[3px] border-t-brand bg-surface shadow-sm p-4 sm:p-5">
          <input type="hidden" name="id" value={id} />

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">Número</label>
            <input
              name="numero"
              defaultValue={c.numero}
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Locador</label>
              <input
                name="locador_nome"
                defaultValue={c.locador?.nome ?? ""}
                list="lista-clientes-locacao"
                placeholder="Digite ou escolha um nome"
                autoComplete="off"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Locatário</label>
              <input
                name="locatario_nome"
                defaultValue={c.locatario?.nome ?? ""}
                list="lista-clientes-locacao"
                placeholder="Digite ou escolha um nome"
                autoComplete="off"
                className={INPUT_CLASS}
              />
            </div>
          </div>


          <div className="rounded-xl border border-border/70 bg-background p-4">
            <h3 className="mb-3 text-sm font-semibold text-ink">Endereço do imóvel e identificação condominial</h3>
            <div className="grid gap-3 sm:grid-cols-4">
              <label className="sm:col-span-3 text-xs font-medium text-ink-muted">Endereço completo (quadra, lote, bloco, unidade, bairro, cidade/UF)
                <input name="imovel_endereco" defaultValue={c.imoveis?.endereco??""} required className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="text-xs font-medium text-ink-muted">CEP
                <input name="imovel_cep" defaultValue={c.imoveis?.cep??""} inputMode="numeric" placeholder="00000-000"
                  maxLength={9} className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="sm:col-span-2 text-xs font-medium text-ink-muted">Condomínio / edifício
                <input name="condominio_nome" defaultValue={c.condominio_nome??""} className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="text-xs font-medium text-ink-muted">Bloco
                <input name="condominio_bloco" defaultValue={c.condominio_bloco??""} className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="text-xs font-medium text-ink-muted">Unidade
                <input name="condominio_unidade" defaultValue={c.condominio_unidade??""} className={`${INPUT_CLASS} mt-1`}/>
              </label>
            </div>
            <p className="mt-2 text-xs text-ink-muted">Esses dados são utilizados nas solicitações de inadimplência às administradoras. Não altere a identificação sem verificar o documento.</p>
          </div>

          <div className="rounded-xl border border-border/70 bg-background p-4">
            <h3 className="mb-3 text-sm font-semibold text-ink">Condições contratuais</h3>
            <label className="mb-3 flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" name="prazo_indeterminado" defaultChecked={c.prazo_indeterminado} className="size-5 accent-brand"/>
              <span>Prazo indeterminado<small className="block text-ink-muted">Mantém o aniversário anual e a data anterior para consulta. Desmarque para voltar a acompanhar o vencimento.</small></span>
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-medium text-ink-muted">Início da vigência
                <input type="date" name="vigencia_inicio" defaultValue={c.vigencia_inicio??""} className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="text-xs font-medium text-ink-muted">Fim da vigência original ou renovada
                <input type="date" name="vigencia_fim" defaultValue={c.vigencia_fim??""} className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="text-xs font-medium text-ink-muted">Primeiro vencimento
                <input type="date" name="primeiro_aluguel_vencimento" defaultValue={c.primeiro_aluguel_vencimento??""} className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="text-xs font-medium text-ink-muted">Aluguel mensal (R$)
                <input type="number" min="0" step="0.01" name="aluguel_valor" defaultValue={c.aluguel_valor??""}
                  className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="text-xs font-medium text-ink-muted">Dia do vencimento
                <input type="number" min="1" max="31" step="1" name="aluguel_dia_vencimento"
                  defaultValue={c.aluguel_dia_vencimento??""} className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <label className="text-xs font-medium text-ink-muted">Desconto de pontualidade (R$)
                <input type="number" min="0" step="0.01" name="desconto_pontualidade"
                  defaultValue={c.desconto_pontualidade??""} className={`${INPUT_CLASS} mt-1`}/>
              </label>
              <CampoGarantia garantia={c.garantia_locaticia} caucaoCentavos={c.caucao_valor_centavos}/>
              <label className="sm:col-span-3 text-xs font-medium text-ink-muted">Link do contrato no Google Drive
                <input type="url" name="documento_origem_url" defaultValue={c.documento_origem_url??""}
                  placeholder="https://drive.google.com/..." className={`${INPUT_CLASS} mt-1`}/>
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Inscrição IPTU/TLP
              </label>
              <input
                name="iptu_inscricao"
                defaultValue={c.iptu_inscricao ?? ""}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Tipo de IPTU</label>
              <select
                name="iptu_tipo"
                defaultValue={c.iptu_tipo ?? ""}
                className={INPUT_CLASS}
              >
                <option value="">—</option>
                <option value="parcelado">Parcelado</option>
                <option value="cota_unica">Cota única</option>
              </select>
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="emite_nf" defaultChecked={c.emite_nf} className="accent-brand" />
              Emite NF
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Administradora do condomínio
              </label>
              <input
                name="condominio_administradora"
                defaultValue={c.condominio_administradora ?? ""}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Contato do condomínio
              </label>
              <input
                name="condominio_contato"
                defaultValue={c.condominio_contato ?? ""}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <details className="group rounded-lg border border-border bg-background">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 p-3 text-sm font-semibold text-ink">Portal da administradora <ChevronDown size={16} className="text-ink-muted transition group-open:rotate-180" /></summary>
            <div className="space-y-2 border-t border-border p-3">
            <p className="text-xs text-ink-muted">Acesso para consulta de inadimplências, quando disponibilizado pela administradora.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Link do site
                </label>
                <input
                  name="portal_administradora_url"
                  defaultValue={c.portal_administradora_url ?? ""}
                  placeholder="https://..."
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Login</label>
                <input
                  name="portal_administradora_login"
                  defaultValue={c.portal_administradora_login ?? ""}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            {senhaPortal && (
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <SenhaPortal contratoId={id} existe={senhaPortal.existe} atualizadoEm={senhaPortal.atualizadoEm} />
              </div>
            )}
            {c.portal_administradora_url && (
              <a
                href={c.portal_administradora_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs font-medium text-brand hover:underline"
              >
                Abrir portal da administradora →
              </a>
            )}
            </div>
          </details>

          <div>
            <p className="mb-2 text-xs font-medium text-ink-muted">
              Quem paga cada conta neste contrato
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <ResponsavelSelect label="IPTU / TLP" name="responsavel_iptu" value={c.responsavel_iptu} />
              <ResponsavelSelect
                label="Condomínio"
                name="responsavel_condominio"
                value={c.responsavel_condominio}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">Observações</label>
            <textarea
              name="observacoes"
              defaultValue={c.observacoes ?? ""}
              rows={3}
              className={INPUT_CLASS}
            />
          </div>

          <BotaoEnviar
            className={PRIMARY_BUTTON_CLASS}
          >
            Salvar contrato
          </BotaoEnviar>
        </form>

        <datalist id="lista-clientes-locacao">
          {[c.locador?.nome, c.locatario?.nome].filter(Boolean).map((n) => (
            <option key={n} value={n!} />
          ))}
        </datalist>

      </section>

      <details id="gestao-contrato" className="group scroll-mt-20 rounded-xl border border-border/70 bg-surface shadow-sm">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-ink">Gestão do contrato <ChevronDown size={16} className="text-ink-muted transition group-open:rotate-180" /></summary>
        <div className="space-y-4 border-t border-border p-4">
          {c.ativo ? (
            <>
              <p className="mb-2 text-xs text-ink-muted">
                Encerrar move esse contrato pra uma área separada de contratos encerrados —
                não apaga nada, dá pra reativar depois.
              </p>
              <form action={encerrarContrato}>
                <input type="hidden" name="id" value={id} />
                <BotaoEnviar
                  className="min-h-11 rounded-md border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
                >
                  Encerrar contrato
                </BotaoEnviar>
              </form>
            </>
          ) : (
            <form action={reativarContrato}>
              <input type="hidden" name="id" value={id} />
              <BotaoEnviar
                className="min-h-11 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
              >
                Reativar contrato
              </BotaoEnviar>
            </form>
          )}
      <div className="border-t border-border pt-3"><form action={apagarContrato}>
        <input type="hidden" name="id" value={id} />
        <BotaoComConfirmacao
          mensagem="Apagar este contrato? Essa ação não pode ser desfeita."
          className="min-h-11 text-xs font-semibold text-rose-700 hover:underline"
        >
          Apagar contrato
        </BotaoComConfirmacao>
      </form>
      </div></div></details>
        </div>,
        rescisao: <div className="space-y-4">
      {/* Rescisão */}
      <section id="rescisao-contrato" className="scroll-mt-20">
        {erroRescisao ? <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Não foi possível carregar a rescisão. Atualize a página antes de iniciar ou alterar o processo.</p> : rescisaoAtiva ? (
          <div className="rounded-xl border border-border/60 bg-surface shadow-sm p-5">
            <div className="mb-1">
              <CabecalhoSecao
                icon={FileWarning}
                titulo="Rescisão do contrato"
                acao={
                  <span className="text-xs text-ink-muted">
                    {rescisaoEtapas.filter((e) => e.status === "concluida").length} de{" "}
                    {rescisaoEtapas.length} etapas concluídas
                  </span>
                }
              />
            </div>
            <p className="mb-4 text-xs text-ink-muted">
              Aviso recebido em{" "}
              {new Date(rescisaoAtiva.data_aviso + "T00:00:00").toLocaleDateString("pt-BR")}
            </p>

            {c.ativo && categoriaLocacao && editaLocacao && <details className="mb-4">
              <summary className="cursor-pointer text-sm font-semibold text-brand">Cancelar solicitação de rescisão</summary>
              <form action={cancelarRescisao} className="mt-2 space-y-3 rounded-lg border border-border p-3">
                <input type="hidden" name="contrato_id" value={id}/>
                <input type="hidden" name="rescisao_id" value={rescisaoAtiva.id}/>
                <p className="text-sm">O contrato permanece ativo. O pedido sai do quadro e as etapas ficam preservadas. Confira eventuais vistorias e cobranças já agendadas.</p>
                <label className="block text-sm">Motivo<input className={INPUT_CLASS} name="motivo" required maxLength={500} defaultValue="O inquilino desistiu da rescisão."/></label>
                <BotaoComConfirmacao mensagem="Cancelar este pedido de rescisão e manter o contrato ativo?" className={PRIMARY_BUTTON_CLASS}>Confirmar cancelamento</BotaoComConfirmacao>
              </form>
            </details>}
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Mantenha contato pelo menos uma vez por semana com o inquilino e com o
              proprietário durante todo o processo, atualizando os dois sobre o andamento.
            </div>

            <div className="space-y-2">
              {rescisaoEtapas.map((etapa) => {
                const itensEtapa = rescisaoChecklist.filter((it) => it.etapa_id === etapa.id);
                return (
                  <details
                    key={etapa.id}
                    open={etapa.id === etapaAtual?.id}
                    className="group rounded-lg border border-border/60 bg-background"
                  >
                    <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <p className="text-sm font-medium text-ink">
                        {etapa.ordem}. {etapa.nome}
                      </p>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${
                          etapa.status === "concluida"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-border-strong bg-surface text-ink-muted"
                        }`}
                      >
                        {etapa.status === "concluida"
                          ? `Concluída${etapa.data_realizada ? " em " + new Date(etapa.data_realizada + "T00:00:00").toLocaleDateString("pt-BR") : ""}`
                          : "Pendente"}
                      </span>
                      <ChevronDown size={16} className="ml-auto shrink-0 text-ink-muted transition group-open:rotate-180" />
                    </summary>
                    <div className="border-t border-border px-4 pb-4 pt-2">
                    {etapa.nome === "Vistoria de saída" && (
                      <p className="mt-1.5 text-[11px] text-ink-muted">
                        Se a vistoria apontar reparos necessários, conclua marcando os itens
                        abaixo e depois reabra esta etapa quando precisar de uma nova rodada de
                        vistoria — o ciclo se repete até o imóvel ser aceito.
                      </p>
                    )}

                    {itensEtapa.length > 0 && (
                      <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
                        {itensEtapa.map((item) => (
                          <li key={item.id} className="flex items-center gap-2 text-sm">
                            <form action={alternarChecklistItemRescisao}>
                              <input type="hidden" name="item_id" value={item.id} />
                              <input type="hidden" name="contrato_id" value={id} />
                              <input
                                type="hidden"
                                name="concluido_atual"
                                value={String(item.concluido)}
                              />
                              <BotaoEnviar className="flex min-h-11 items-center gap-3 text-left">
                                <span
                                  className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border ${
                                    item.concluido
                                      ? "border-brand bg-brand text-white"
                                      : "border-border-strong bg-surface"
                                  }`}
                                >
                                  {item.concluido && (
                                    <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                                      <path
                                        d="M2 6.5L4.5 9L10 3"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                  )}
                                </span>
                                <span
                                  className={
                                    item.concluido ? "text-ink-muted line-through" : "text-ink"
                                  }
                                >
                                  {item.descricao}
                                </span>
                              </BotaoEnviar>
                            </form>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-3 border-t border-border pt-3">
                      {etapa.status !== "concluida" ? (
                        <form action={concluirEtapaRescisao}>
                          <input type="hidden" name="etapa_id" value={etapa.id} />
                          <input type="hidden" name="rescisao_id" value={rescisaoAtiva.id} />
                          <input type="hidden" name="contrato_id" value={id} />
                          <BotaoEnviar
                            className="min-h-11 rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                          >
                            Concluir etapa
                          </BotaoEnviar>
                        </form>
                      ) : (
                        <form action={reabrirEtapaRescisao}>
                          <input type="hidden" name="etapa_id" value={etapa.id} />
                          <input type="hidden" name="rescisao_id" value={rescisaoAtiva.id} />
                          <input type="hidden" name="contrato_id" value={id} />
                          <BotaoEnviar
                            className="min-h-11 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-background"
                          >
                            Reabrir
                          </BotaoEnviar>
                        </form>
                      )}
                    </div>
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border/60 bg-surface shadow-sm p-5">
            <CabecalhoSecao
              icon={FileWarning}
              titulo="Rescisão do contrato"
              descricao="Use quando o inquilino avisar (por e-mail, de preferência) que vai encerrar o contrato. Isso cria o passo a passo completo pra acompanhar, do aviso até a entrega do imóvel."
            />
            <form action={iniciarRescisao} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="contrato_id" value={id} />
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Data do aviso
                </label>
                <input
                  type="date"
                  name="data_aviso"
                  defaultValue={hojeISO()}
                  className={INPUT_CLASS}
                />
              </div>
              <BotaoEnviar
                className={PRIMARY_BUTTON_CLASS}
              >
                Iniciar rescisão
              </BotaoEnviar>
            </form>
          </div>
        )}
        {!!canceladas?.length && <details className="mt-3 rounded-lg border border-border p-3 text-sm">
          <summary className="cursor-pointer">Pedidos cancelados ({canceladas.length})</summary>
          {canceladas.map(r=><p className="mt-2" key={r.id}>Aviso de {dataContratoBR(r.data_aviso)} · Cancelado em {new Date(r.cancelada_em!).toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo"})} · {r.motivo_cancelamento}</p>)}
        </details>}
      </section>

        </div>,
      }} />
    </div>
  );
}

function ResumoContratoCampo({ titulo, valor, detalhe, cor, icon }: { titulo: string; valor: string; detalhe?: string; cor: string; icon: ReactNode }) {
  return <div className={CARD_CLASS + " min-w-0 border-t-[3px] p-4 " + cor}>
    <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted">{icon}<span>{titulo}</span></div>
    <p className="mt-2 break-words text-lg font-bold leading-tight text-ink sm:text-xl">{valor}</p>
    {detalhe && <p className="mt-1 break-words text-xs text-ink-muted">{detalhe}</p>}
  </div>;
}

function LinhaAcompanhamento({ href, titulo, detalhe, status, perigo = false }: { href: string; titulo: string; detalhe: string; status?: string; perigo?: boolean }) {
  return <a href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-background">
    <div className="min-w-0 flex-1">
      <p className="break-words text-sm font-semibold text-ink">{titulo}</p>
      <p className="mt-0.5 break-words text-xs text-ink-muted">{detalhe}</p>
    </div>
    {status && <span className={"max-w-[40%] rounded-full px-2 py-1 text-center text-xs font-medium " + (perigo ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-800")}>{status}</span>}
    <ChevronRight size={16} className="shrink-0 text-brand" />
  </a>;
}

function ResponsavelSelect({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: ResponsavelPagamentoLocacao | null;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-ink-muted">{label}</label>
      <select
        name={name}
        defaultValue={value ?? ""}
        className={INPUT_CLASS}
      >
        <option value="">—</option>
        <option value="locador">Locador</option>
        <option value="locatario">Locatário</option>
        <option value="imobiliaria">Imobiliária</option>
      </select>
    </div>
  );
}
