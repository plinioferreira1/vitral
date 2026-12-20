
import { SecaoFormularioV08 } from "@/components/secao-formulario-v08";
import { INPUT_CLASS } from "@/components/ui/styles";
import { nomeModalidade } from "@/lib/processos/modalidade";
import { agruparFontes } from "@/lib/vendas/fontes-leads";
import { obterFontesLead } from "@/lib/vendas/fontes-leads-server";
import { SeletorCorretor } from "@/components/seletor-corretor";
import { CampoCorretorIndicacao } from "@/components/campo-corretor-indicacao";
import { NavegacaoSecoes } from "@/components/navegacao-secoes";
import { AtalhoSecaoProcesso } from "@/components/atalho-secao-processo";
import { HISTORICO_VGV } from "../../painel-sacra/dados";
import { AtualizacoesCorretor } from "../../minhas-vendas/atualizacoes-equipe";
import { identificacaoProcesso } from "@/lib/identificacao-processo";
import type { Etapa } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { anexarUrgencia, URGENCIA_COR, URGENCIA_LABEL, formatarPrazo } from "@/lib/alertas";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { VoltarLink } from "@/components/voltar-link";
import { AtalhoTermoEntrega } from "../../vendas/termos-entrega/atalho";
import { CampoMoeda } from "@/components/campo-moeda";
import { BotaoExportarLinhaTempo } from "@/components/botao-exportar-linha-tempo";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import { BotaoSubmit } from "@/components/botao-submit";
import { apagarProcesso } from "../bulk-actions";
import {
  alternarChecklistItem,
  alternarEtapaPadrao,
  salvarComissao,
  adicionarComentario,
  salvarDadosProcesso,
  criarLinhaTempoPadrao,
} from "./actions";
import { EditorLinhaTempo } from "@/components/editor-linha-tempo";
import { PainelDetalheV08 } from "@/components/detalhe-v08";
import {
  MessageSquare,
  History,
  CalendarDays,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  type LucideIcon,
  Trash2,
  ChevronDown,
  Wallet,
  UserRound,
  ClipboardList,
} from "lucide-react";
import { FormularioNativo } from "@/components/formulario-nativo";
import { CamposCartorio } from "./campos-cartorio";
import { BotaoEnviar } from "@/components/botao-enviar";
import { ETAPAS_OPCIONAIS, ehEtapaIntermediaria, mesmaEtapa } from "@/lib/vendas/lembretes";
import { ModalEdicaoProcesso } from "@/components/modal-edicao-processo";
import { ChecklistProcesso } from "./checklist-processo";
import { opcoesBancos } from "@/lib/processos/bancos";
import { ComissoesVenda, type RegistroComissao } from "./comissoes-venda";

export default async function ProcessoDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // 1ª rodada: tudo que só depende do id do processo, em paralelo
  // (antes eram 10 consultas em fila).
  const [
    { data: processo },
    { data: comissoes },
    { data: corretoresLista },
    { data: bancosLista },
    { data: usuariosLista },
    { data: etapasRaw },
    { data: comentarios },
    { data: historico },
  ] = await Promise.all([
    supabase
      .from("processos")
      .select(
        `id, tenant_id, numero_processo, codigo_san, numero_proposta_contrato, status, valor_total, valor_financiado, modalidade_financiamento, origem, fonte_lead, fonte_lead_observacoes, data_venda, mes_venda, categoria, data_criacao,
         data_assinatura, data_final_contrato, imovel_id, corretor_id, captador_id, indicacao_id, responsavel_id, participacao_vgv_revisada,
         comprador:clientes!processos_comprador_id_fkey ( nome, telefone ),
         vendedor:clientes!processos_vendedor_id_fkey ( nome, telefone ),
         imoveis ( endereco ), bancos ( nome ),
         corretores!processos_corretor_id_fkey ( nome ), usuarios ( nome ), modelos_processo ( nome ),
         captador:corretores!processos_captador_id_fkey ( nome ),
         indicacao:corretores!processos_indicacao_id_fkey ( nome )`
      )
      .eq("id", id)
      .single(),
    supabase
      .from("comissoes")
      .select("*, corretores!comissoes_beneficiario_id_fkey ( nome )")
      .eq("processo_id", id)
      .order("criado_em", { ascending: true }),
    supabase.from("corretores").select("id, nome, usuario_id").order("nome"),
    supabase.from("bancos").select("id, nome").order("nome"),
    supabase.from("usuarios").select("id, nome").eq("ativo", true).order("nome"),
    supabase
      .from("etapas")
      .select("*, usuarios ( nome )")
      .eq("processo_id", id)
      .order("ordem", { ascending: true }),
    supabase
      .from("comentarios")
      .select("*, usuarios ( nome )")
      .eq("processo_id", id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("historico")
      .select("*, usuarios ( nome )")
      .eq("processo_id", id)
      .order("criado_em", { ascending: false })
      .limit(20),
  ]);

  if (!processo) notFound();

  const etapas = anexarUrgencia((etapasRaw ?? []) as Etapa[]); // status é texto livre no banco
  const etapaIds = (etapasRaw ?? []).map((e) => e.id);

  // 2ª rodada: o que depende da categoria do processo e dos ids das etapas.
  const [{ data: etapasPadrao }, { data: checklistItens }] = await Promise.all([
    supabase
      .from("etapas_padrao")
      .select("id, nome, ordem, categoria, tipo")
      .eq("categoria", processo.categoria)
      .order("ordem", { ascending: true }),
    etapaIds.length
      ? supabase.from("checklist_itens").select("*").in("etapa_id", etapaIds).order("ordem")
      : Promise.resolve({ data: [] }),
  ]);

  type P = typeof processo & {
    comprador: { nome: string; telefone: string | null } | null;
    vendedor: { nome: string; telefone: string | null } | null;
    imoveis: { endereco: string } | null;
    bancos: { nome: string } | null;
    corretores: { nome: string } | null;
    usuarios: { nome: string } | null;
    modelos_processo: { nome: string } | null;
    indicacao: { nome: string } | null;
    indicacao_id: string | null;
    categoria: string;
    valor_financiado: number | null;
    modalidade_financiamento: string | null;
    origem: string | null;
    fonte_lead: string | null;
    fonte_lead_observacoes: string | null;
    data_venda: string | null;
    mes_venda: string | null;
    data_assinatura: string | null;
    data_final_contrato: string | null;
    imovel_id: string | null;
    codigo_san: string | null;
    numero_proposta_contrato: string | null;
  };
  const p = processo as unknown as P & { tenant_id: string };
  const fontesPersonalizadas = p.categoria === "venda" ? await obterFontesLead(p.tenant_id) : [];
  const gruposFontes = agruparFontes(fontesPersonalizadas);
  const participacaoHistorica = !p.participacao_vgv_revisada ? HISTORICO_VGV.find(h => h.processoId === p.id)?.participantesIds : undefined;
  const nomeHistorico = (indice: number) => corretoresLista?.find(c => c.id === participacaoHistorica?.[indice])?.nome;
  const captadorExibido = p.captador?.nome ?? nomeHistorico(0);
  const vendedorExibido = p.corretores?.nome ?? nomeHistorico((participacaoHistorica?.length ?? 1) - 1);
  const ehFinanciamento = p.categoria === "financiamento";

  const etapasPadraoSequencial = (etapasPadrao ?? []).filter((ep) => ep.tipo === "sequencial");
  const etapasPadraoEspecial = (etapasPadrao ?? []).filter((ep) => ep.tipo === "especial");

  const etapasSequenciais = etapas.filter((e) => !e.especial);
  const etapasEspeciaisAtivas = etapas.filter((e) => e.especial);
  const etapasConcluidas = etapasSequenciais.filter((e) => e.status === "concluida").length;
  const etapasAtrasadas = etapasSequenciais.filter((e) => e.urgencia === "atrasada").length;
  const indiceEtapaAtual = etapasSequenciais.findIndex((e) => e.status !== "concluida");
  const etapaAtual = indiceEtapaAtual >= 0 ? etapasSequenciais[indiceEtapaAtual] : null;
  const progresso = etapasSequenciais.length
    ? Math.round((etapasConcluidas / etapasSequenciais.length) * 100)
    : 0;

  return (
    <div className="mx-auto w-full min-w-0 space-y-4">
      <NavegacaoSecoes secoes={[
        { id: "resumo-processo", label: "Resumo" },
        { id: "prazos-processo", label: "Linha do tempo" }, { id: "etapas-processo", label: "Etapas" },
        { id: "dados-processo", label: "Dados e responsáveis" },
        ...(ehFinanciamento ? [{ id: "checklist-processo", label: "Checklist de conformidade" }] : []),
        { id: "comissao-processo", label: "Comissão" },
        ...(!ehFinanciamento && p.categoria === "venda" ? [{ id: "atualizacoes-corretor", label: "Atualizações ao corretor" }] : []),
        { id: "comunicacao-processo", label: "Comentários internos" },
        { id: "historico-processo", label: "Histórico" },
      ]} />
      <div id="resumo-processo" className="v08-card v08-marca scroll-mt-20 rounded-xl border border-border bg-surface shadow-sm">
        <div className="p-4 md:p-5">
        <VoltarLink
          href={p.categoria === "financiamento" ? "/financiamentos?aba=andamento" : "/vendas?aba=andamento"}
          label={p.categoria === "financiamento" ? "Financiamentos" : "Vendas"}
        />
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-full lg:basis-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand">
                {p.categoria === "financiamento" ? "Financiamento" : "Venda"}
              </span>
              <span className="text-xs font-medium tabular-nums text-ink-muted">{identificacaoProcesso(p, ehFinanciamento ? "financiamento" : "venda")}</span>
              <span
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  p.status === "concluido"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : p.status === "cancelado"
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-blue-200 bg-blue-50 text-blue-700"
                }`}
              >
                {p.status === "concluido"
                  ? "Concluído"
                  : p.status === "cancelado"
                    ? "Cancelado"
                    : "Em andamento"}
              </span>
            </div>
            <h1 className="mt-2 break-words text-xl font-bold leading-tight tracking-tight text-ink md:text-[26px]">
              {p.imoveis?.endereco ?? p.comprador?.nome ?? "Processo sem identificação"}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {p.modelos_processo?.nome ?? "Processo"} · {p.comprador?.nome ?? "Sem comprador"}
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:shrink-0 [&>a]:min-h-11">
          <ModalEdicaoProcesso
            key={`editar-${p.id}-${p.comprador?.nome}-${p.vendedor?.nome}-${p.imoveis?.endereco}-${p.bancos?.nome}-${p.corretores?.nome}-${p.usuarios?.nome}-${p.codigo_san}-${p.numero_proposta_contrato}-${p.valor_total}-${p.valor_financiado}-${p.modalidade_financiamento}-${p.origem}-${p.indicacao?.nome}-${p.data_assinatura}-${p.data_final_contrato}`}
          >
            <form
              action={salvarDadosProcesso}
              className="v08-form space-y-3"
            >
              <input type="hidden" name="processo_id" value={p.id} />

              <SecaoFormularioV08 titulo="Partes e imóvel" tom="marca">
              <div className="grid gap-3 sm:grid-cols-2">
                <CampoTexto label="Comprador" name="comprador_nome" defaultValue={p.comprador?.nome} />
                <CampoTexto label="Telefone" name="comprador_telefone" defaultValue={p.comprador?.telefone} />
              </div>

              {!ehFinanciamento && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <CampoTexto label="Vendedor" name="vendedor_nome" defaultValue={p.vendedor?.nome} />
                  <CampoTexto label="Telefone" name="vendedor_telefone" defaultValue={p.vendedor?.telefone} />
                </div>
              )}

              <CampoTexto label="Imóvel" name="imovel_endereco" defaultValue={p.imoveis?.endereco} />
              </SecaoFormularioV08>

              <SecaoFormularioV08 titulo="Identificação e responsáveis" tom="azul">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="editar-banco" className="mb-1 block text-xs font-medium text-ink-muted">Banco</label>
                  <select
                    id="editar-banco"
                    name="banco_nome"
                    defaultValue={p.bancos?.nome ?? ""}
                    className="min-h-11 w-full rounded-md border border-border bg-surface px-2 py-1.5 text-sm text-ink outline-none focus:border-brand"
                  >
                    <option value="">Não informado</option>
                    {opcoesBancos((bancosLista ?? []).map((b) => b.nome), p.bancos?.nome).map((nome) => (
                      <option key={nome} value={nome}>{nome}</option>
                    ))}
                  </select>
                </div>
                <SeletorCorretor nome="corretor_id" rotulo={p.categoria === "venda" ? "Corretor vendedor" : "Corretor"} corretores={corretoresLista ?? []} atual={p.corretor_id ?? participacaoHistorica?.[(participacaoHistorica?.length ?? 1) - 1]} />
              </div>

              {p.categoria === "venda" && <SeletorCorretor nome="captador_id" rotulo="Captador (opcional)" corretores={corretoresLista ?? []} atual={p.captador_id ?? participacaoHistorica?.[0]} />}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="editar-responsavel" className="mb-1 block text-xs font-medium text-ink-muted">Responsável</label>
                  <select
                    id="editar-responsavel"
                    name="responsavel_id"
                    defaultValue={p.responsavel_id ?? ""}
                    className="min-h-11 w-full rounded-md border border-border bg-surface px-2 py-1.5 text-sm text-ink outline-none focus:border-brand"
                  >
                    <option value="">Não definido</option>
                    {p.responsavel_id && !(usuariosLista ?? []).some((u) => u.id === p.responsavel_id) && (
                      <option value={p.responsavel_id}>{p.usuarios?.nome ?? "Responsável atual"} (inativo)</option>
                    )}
                    {(usuariosLista ?? []).map((u) => (
                      <option key={u.id} value={u.id}>{u.nome}</option>
                    ))}
                  </select>
                </div>
                <CampoTexto label={ehFinanciamento ? "Proposta/contrato" : "Código SAN"} name={ehFinanciamento ? "numero_proposta_contrato" : "codigo_san"} defaultValue={ehFinanciamento ? p.numero_proposta_contrato : p.codigo_san} />
              </div>

              </SecaoFormularioV08>
              {p.categoria === "venda" && (
                <SecaoFormularioV08 titulo="Origem do lead da venda" tom="ouro">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-ink-muted">Fonte do lead
                      <select name="fonte_lead" defaultValue={p.fonte_lead ?? ""} className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"><option value="">Não informado</option>{p.fonte_lead && !fontesPersonalizadas.some(f => f.nome === p.fonte_lead) && <option value={p.fonte_lead}>{p.fonte_lead} (histórico)</option>}{gruposFontes.map(grupo => <optgroup key={grupo.id} label={grupo.titulo}>{grupo.fontes.map(f => <option key={f.nome} value={f.nome}>{f.nome}</option>)}</optgroup>)}</select>
                    </label>
                    <label className="block text-xs font-medium text-ink-muted">Mês da venda
                      <input name="mes_venda" type="month" defaultValue={p.mes_venda ?? p.data_venda?.slice(0,7) ?? ""} className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink" />
                    </label>
                  </div>
                  <label className="block text-xs font-medium text-ink-muted">Observação da origem
                    <input name="fonte_lead_observacoes" maxLength={500} defaultValue={p.fonte_lead_observacoes ?? ""} placeholder="Ex.: indicação do porteiro do condomínio" className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink" />
                  </label>
                  <p className="text-xs text-ink-muted">Esta origem alimenta automaticamente o relatório Vendas → Fontes de leads.</p>
                </SecaoFormularioV08>
              )}

              <SecaoFormularioV08 titulo={ehFinanciamento ? "Valores e financiamento" : "Valores e prazos"} tom="verde">
              {ehFinanciamento && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">
                        Valor financiado
                      </label>
                      <CampoMoeda name="valor_financiado" defaultValue={p.valor_financiado} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">Modalidade</label>
                      <select name="modalidade_financiamento" defaultValue={p.modalidade_financiamento ?? ""} className={INPUT_CLASS}>
                        <option value="">Não informada</option>
                        <option value="sbpe">SBPE</option>
                        <option value="mcmv">Minha Casa Minha Vida (MCMV)</option>
                      </select>
                    </div>
                    <CampoTexto label="Origem" name="origem" defaultValue={p.origem} />
                  </div>
                  <CampoCorretorIndicacao base="indicacao" rotulo="Indicação" corretores={corretoresLista ?? []} atual={p.indicacao_id} />
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  {ehFinanciamento ? "Valor do imóvel" : "Valor"}
                </label>
                <CampoMoeda name="valor_total" defaultValue={p.valor_total} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Data de assinatura
                  </label>
                  <input
                    type="date"
                    name="data_assinatura"
                    defaultValue={p.data_assinatura ?? ""}
                    className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Data final do contrato
                  </label>
                  <input
                    type="date"
                    name="data_final_contrato"
                    defaultValue={p.data_final_contrato ?? ""}
                    className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-brand"
                  />
                </div>
              </div>

              </SecaoFormularioV08>

              <div className="v08-form-actions flex justify-end">
                <BotaoSubmit className="min-h-11 w-full rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90 sm:w-auto">Salvar alterações</BotaoSubmit>
              </div>
            </form>
          </ModalEdicaoProcesso>
          {!ehFinanciamento && p.categoria === "venda" && <AtalhoTermoEntrega processoId={p.id} />}

          <form action={apagarProcesso}>
            <input type="hidden" name="id" value={p.id} />
            <BotaoComConfirmacao
              mensagem="Excluir este processo? Etapas, comentários, histórico e comissões dele também serão apagados. Essa ação não pode ser desfeita."
              textoEnviando="Excluindo…"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-rose-200 bg-surface px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
            >
              <Trash2 size={15} aria-hidden="true" /> Excluir
            </BotaoComConfirmacao>
          </form>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
          <ResumoProcesso
            icon={CheckCircle2}
            label="Progresso"
            value={`${progresso}%`}
            detail={`${etapasConcluidas} de ${etapasSequenciais.length} etapas`}
            tom="verde"
            progress={progresso}
          />
          <ResumoProcesso
            icon={Clock3}
            label="Etapa atual"
            value={etapaAtual?.nome ?? (etapasSequenciais.length ? "Concluído" : "Sem etapas")}
            detail={etapaAtual?.data_prevista ? `Prazo ${format(parseISO(etapaAtual.data_prevista), "dd/MM/yyyy")}` : "Sem prazo definido"}
            tom="dourado"
          />
          <ResumoProcesso
            icon={AlertTriangle}
            label="Atenção"
            value={etapasAtrasadas ? `${etapasAtrasadas} atrasada${etapasAtrasadas === 1 ? "" : "s"}` : "Tudo em dia"}
            detail={etapasAtrasadas ? "Requer acompanhamento" : "Nenhuma etapa vencida"}
            tom={etapasAtrasadas ? "vermelho" : "verde"}
          />
          <ResumoProcesso
            icon={CalendarDays}
            label="Prazo final"
            value={p.data_final_contrato ? format(parseISO(p.data_final_contrato), "dd/MM/yyyy") : "Não definido"}
            detail={p.data_assinatura ? `Assinado em ${format(parseISO(p.data_assinatura), "dd/MM/yyyy")}` : "Contrato sem assinatura"}
            tom="azul"
          />
        </div>


        </div>
      </div>

      {/* Situação especial ativa (se houver). Uma situação especial em aberto impede
          que o processo seja concluído sozinho, então ela precisa de um "Concluir". */}
      {etapasEspeciaisAtivas.some((e) => e.status !== "concluida") && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            ⚠ Situação especial em aberto
          </p>
          {etapasSequenciais.length > 0 && etapasSequenciais.every((e) => e.status === "concluida") && p.status !== "concluido" && (
            <p className="mt-1 text-sm text-amber-900">
              Todas as etapas da linha do tempo foram concluídas. Conclua a situação especial abaixo para o processo ser encerrado.
            </p>
          )}
          <ul className="mt-2 space-y-2">
            {etapasEspeciaisAtivas.filter((e) => e.status !== "concluida").map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                  {e.nome}
                </span>
                <FormularioNativo action={`/processos/${p.id}/etapas`} className="flex items-center gap-2">
                  <input type="hidden" name="acao" value="concluir" />
                  <input type="hidden" name="etapa_id" value={e.id} />
                  <input type="hidden" name="processo_id" value={p.id} />
                  <BotaoEnviar textoEnviando="Concluindo…" className="min-h-9 rounded-md border border-amber-300 bg-surface px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100">
                    Concluir
                  </BotaoEnviar>
                </FormularioNativo>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Timeline */}
      <section id="prazos-processo" className="v08-card v08-ouro min-w-0 scroll-mt-20 rounded-xl border border-border bg-surface shadow-sm">
        <div className="v08-form-heading flex flex-col gap-3 rounded-t-lg px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><CalendarDays size={19} className="text-amber-800" aria-hidden /> Linha do tempo</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {etapaAtual ? `Etapa atual: ${etapaAtual.nome}` : etapasSequenciais.length ? "Todas as etapas foram concluídas" : "Ainda sem etapas"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 [&>button]:min-h-11">
            <details className="relative">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-brand hover:bg-background">
                Editar linha do tempo
              </summary>
              <div className="absolute left-0 z-20 mt-1 w-[min(26rem,calc(100vw-4rem))] rounded-xl border border-border bg-surface p-2 shadow-lg sm:left-auto sm:right-0">
                <EditorLinhaTempo
                  processoId={p.id}
                  etapasIniciais={etapasSequenciais.map((e) => ({
                    id: e.id,
                    nome: e.nome,
                    status: e.status,
                  }))}
                />
              </div>
            </details>
            <BotaoExportarLinhaTempo
              titulo={p.modelos_processo?.nome ?? "Processo"}
              subtitulo={`${p.imoveis?.endereco ?? "Imóvel não informado"}: ${p.comprador?.nome ?? "Sem comprador"}`}
              etapas={etapasSequenciais.map((e) => ({ nome: e.nome, status: e.status }))}
            />
          </div>
        </div>
        <div className="min-w-0 p-4 sm:p-5">
        {etapasSequenciais.length === 0 && (
          <div className="rounded-xl border border-dashed border-border-strong bg-background p-5 text-center">
            <p className="text-sm font-semibold text-ink">Este processo ainda não tem linha do tempo</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted">
              Crie com as etapas padrão ({etapasPadraoSequencial.filter((ep) => !ETAPAS_OPCIONAIS.includes(ep.nome)).map((ep) => ep.nome).join(", ")}). Depois é só ajustar os prazos e, em “Editar linha do tempo”, incluir quantas intermediárias o contrato tiver.
            </p>
            <form action={criarLinhaTempoPadrao} className="mt-3">
              <input type="hidden" name="processo_id" value={p.id} />
              <BotaoEnviar textoEnviando="Criando…" className="inline-flex min-h-10 items-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
                Criar linha do tempo
              </BotaoEnviar>
            </form>
          </div>
        )}
        {etapasSequenciais.length > 0 && (
          <ol aria-label="Etapas da linha do tempo" className="grid grid-flow-col auto-cols-[minmax(144px,1fr)] gap-2 overflow-x-auto overscroll-x-contain pb-2">
            {etapasSequenciais.map((e, i) => {
              const concluida = e.status === "concluida";
              const atual = i === indiceEtapaAtual;
              const atrasada = e.urgencia === "atrasada";
              const urgente = e.urgencia === "vence_hoje" || e.urgencia === "vence_em_breve";
              const cor = concluida ? "border-emerald-200 bg-emerald-50/70" : atrasada ? "border-rose-200 bg-rose-50/70" : atual || urgente ? "border-amber-200 bg-amber-50/70" : "border-border bg-background/60";
              const corIcone = concluida ? "bg-emerald-100 text-emerald-800" : atrasada ? "bg-rose-100 text-rose-800" : atual || urgente ? "bg-gold-soft text-amber-900" : "bg-surface text-ink-muted";
              const data = concluida ? e.data_realizada : e.data_prevista;
              return (
                <li key={e.id} className="min-w-0">
                  <AtalhoSecaoProcesso secaoId={`etapa-${e.id}`} atual={atual}
                    className={`flex h-full min-h-[104px] flex-col gap-1.5 rounded-lg border px-3 py-2.5 transition hover:border-brand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${cor} ${atual ? "ring-1 ring-brand/30" : ""}`}>
                    <span className="flex items-center gap-1.5">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${corIcone}`}>
                        {concluida ? <CheckCircle2 size={15} aria-hidden /> : i + 1}
                      </span>
                      <span className={`text-[11px] font-semibold leading-tight ${atrasada ? "text-rose-800" : concluida ? "text-emerald-800" : atual || urgente ? "text-amber-900" : "text-ink-muted"}`}>
                        {atual && !atrasada && !urgente ? "Etapa atual" : atual ? `Atual · ${URGENCIA_LABEL[e.urgencia].toLocaleLowerCase("pt-BR")}` : URGENCIA_LABEL[e.urgencia]}
                      </span>
                    </span>
                    <span className="break-words text-xs font-semibold leading-snug text-ink">{e.nome}</span>
                    <span className="mt-auto text-[11px] tabular-nums text-ink-muted">
                      {data ? `${concluida ? "Real." : "Prev."} ${format(parseISO(data), "dd/MM/yyyy")}` : "Sem data registrada"}
                    </span>
                  </AtalhoSecaoProcesso>
                </li>
              );
            })}
          </ol>
        )}
        </div>
      </section>

      {/* Etapas do processo */}
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
      <section id="etapas-processo" className="min-w-0 scroll-mt-20 space-y-2.5">
        <div className="v08-card v08-marca v08-form-heading flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-4 py-3 shadow-sm">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><ClipboardList size={19} className="text-brand" aria-hidden /> Etapas do processo</h2>
            <p className="mt-0.5 text-xs text-ink-muted">Prazos, responsáveis e checklists de cada fase.</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-emerald-800">{etapasConcluidas}/{etapasSequenciais.length} concluídas</span>
        </div>

        {etapasSequenciais.map((etapa, indice) => {
          const itensChecklist = (checklistItens ?? []).filter((c) => c.etapa_id === etapa.id);
          const nome = (etapa as unknown as { usuarios: { nome: string } | null }).usuarios?.nome;

          return (
            <details
              id={`etapa-${etapa.id}`}
              key={etapa.id}
              open={indice === indiceEtapaAtual}
              className={`group min-w-0 scroll-mt-24 rounded-xl border border-l-4 bg-surface shadow-sm transition ${
                etapa.status === "concluida" ? "border-border/70 border-l-emerald-600" : etapa.urgencia === "atrasada" ? "border-rose-200 border-l-rose-600" : indice === indiceEtapaAtual ? "border-brand/30 border-l-brand" : "border-border/70 border-l-stone-300"
              } ${indice === indiceEtapaAtual ? "ring-1 ring-brand/15" : ""}`}
            >
              <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center justify-between gap-2.5 rounded-t-lg px-3 py-3 hover:bg-background/60 sm:flex-nowrap sm:px-4">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                    etapa.status === "concluida"
                      ? "bg-emerald-100 text-emerald-800"
                      : indice === indiceEtapaAtual
                        ? "bg-brand-soft text-brand"
                        : "bg-background text-ink-muted"
                  }`}>
                    {etapa.status === "concluida" ? <CheckCircle2 size={16} /> : indice + 1}
                  </span>
                  <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-ink">{etapa.nome} {indice === indiceEtapaAtual && <span className="ml-1 inline-block rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">Atual</span>}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Responsável: {nome ?? "Não informado"}
                    {etapa.data_prevista && (
                      <>
                        {" · "}
                        Previsto: {format(parseISO(etapa.data_prevista), "dd/MM/yyyy")}
                      </>
                    )}
                    {etapa.data_realizada && (
                      <>
                        {" · "}
                        Realizado: {format(parseISO(etapa.data_realizada), "dd/MM/yyyy")}
                      </>
                    )}
                  </p>
                  {itensChecklist.length > 0 && <p className="mt-0.5 text-[11px] tabular-nums text-ink-muted">{itensChecklist.filter(item => item.concluido).length}/{itensChecklist.length} itens do checklist</p>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                    etapa.status === "concluida"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : URGENCIA_COR[etapa.urgencia]
                  }`}
                >
                  {etapa.status === "concluida"
                    ? "Concluída"
                    : formatarPrazo(etapa.dias_para_vencer) || "Sem data"}
                </span>
                <ChevronDown size={16} className="text-ink-muted transition group-open:rotate-180" aria-hidden />
                </div>
              </summary>

              <div className="v08-form min-w-0 border-t border-border/70 bg-background/30 px-4 pb-4 pt-3">

              {itensChecklist.length > 0 && (
                <ul className="divide-y divide-border/60 rounded-lg border border-border/70 bg-surface px-3">
                  {itensChecklist.map((item) => (
                    <li key={item.id} className="text-sm">
                      <form action={alternarChecklistItem}>
                        <input type="hidden" name="item_id" value={item.id} />
                        <input type="hidden" name="processo_id" value={p.id} />
                        <input
                          type="hidden"
                          name="concluido_atual"
                          value={String(item.concluido)}
                        />
                        <BotaoEnviar className="flex min-h-11 w-full items-center gap-3 py-1.5 text-left">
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
                          <span className={item.concluido ? "text-ink-muted line-through" : "text-ink"}>
                            {item.descricao}
                          </span>
                        </BotaoEnviar>
                      </form>
                    </li>
                  ))}
                </ul>
              )}

              {(etapa.nome === "Registro" || etapa.nome === "Conclusão do Registro") && (
                <div className="mt-3 border-t border-border pt-3">
                  <FormularioNativo action={`/processos/${p.id}/etapas`} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="acao" value="registro" />
                    <input type="hidden" name="etapa_id" value={etapa.id} />
                    <input type="hidden" name="processo_id" value={p.id} />
                    <input
                      type="text"
                      name="numero_registro"
                      defaultValue={
                        (etapa as unknown as { numero_registro: string | null }).numero_registro ?? ""
                      }
                      placeholder="Número do registro (ex: TJDFT20260310047259GSXO)"
                      className="w-full max-w-sm rounded-md border border-border bg-surface px-2 py-1 text-xs outline-none focus:border-brand"
                    />
                    {(() => {
                      const dados = etapasRaw?.find((e) => e.id === etapa.id);
                      // Durante o rollout, mantenha o formulário antigo se o banco ainda não tiver as colunas.
                      if (!dados || !("cartorio_registro" in dados) || !("protocolo_acesso_registro" in dados)) return null;
                      return <CamposCartorio cartorio={typeof dados.cartorio_registro === "string" ? dados.cartorio_registro : null} acessoConfigurado={Boolean(dados.protocolo_acesso_registro)} />;
                    })()}
                    <BotaoEnviar
                      className="shrink-0 rounded-md border border-border px-2 py-1 text-xs text-ink-muted hover:bg-background"
                    >
                      Salvar
                    </BotaoEnviar>
                  </FormularioNativo>
                </div>
              )}

              {ehEtapaIntermediaria(etapa.nome) && (
                <div className="mt-3 border-t border-border pt-3">
                  <FormularioNativo action={`/processos/${p.id}/etapas`} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="acao" value="valor" />
                    <input type="hidden" name="etapa_id" value={etapa.id} />
                    <input type="hidden" name="processo_id" value={p.id} />
                    <label className="block min-w-0">
                      <span className="mb-1 block text-xs font-medium text-ink-muted">Valor da intermediária</span>
                      <span className="flex w-48 max-w-full rounded-md border border-border bg-surface px-2 py-1.5 focus-within:border-brand">
                        <CampoMoeda
                          name="valor"
                          defaultValue={(etapa as unknown as { valor_centavos: number | null }).valor_centavos != null ? Number((etapa as unknown as { valor_centavos: number }).valor_centavos) / 100 : null}
                          className="w-full min-w-0 bg-transparent text-sm outline-none"
                        />
                      </span>
                    </label>
                    <BotaoEnviar className="shrink-0 rounded-md border border-border px-3 py-1.5 text-xs text-ink-muted hover:bg-background">
                      Salvar valor
                    </BotaoEnviar>
                  </FormularioNativo>
                  <p className="mt-1 text-[11px] text-ink-muted">Aparece no lembrete enviado 2 dias antes e na véspera.</p>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3">
                {etapa.status !== "concluida" ? (
                  <FormularioNativo action={`/processos/${p.id}/etapas`} className="flex items-center gap-2">
                    <input type="hidden" name="acao" value="concluir" />
                    <input type="hidden" name="etapa_id" value={etapa.id} />
                    <input type="hidden" name="processo_id" value={p.id} />
                    <BotaoEnviar
                      className="inline-flex min-h-11 items-center rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
                    >
                      Marcar como concluída
                    </BotaoEnviar>
                  </FormularioNativo>
                ) : (
                  <FormularioNativo action={`/processos/${p.id}/etapas`}>
                    <input type="hidden" name="acao" value="reabrir" />
                    <input type="hidden" name="etapa_id" value={etapa.id} />
                    <input type="hidden" name="processo_id" value={p.id} />
                    <BotaoEnviar
                      className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-background"
                    >
                      Reabrir
                    </BotaoEnviar>
                  </FormularioNativo>
                )}

                <FormularioNativo action={`/processos/${p.id}/etapas`} className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <input type="hidden" name="acao" value="prazo" />
                  <input type="hidden" name="etapa_id" value={etapa.id} />
                  <input type="hidden" name="processo_id" value={p.id} />
                  <input
                    type="date"
                    name="data_prevista"
                    aria-label={`Prazo de ${etapa.nome}`}
                    defaultValue={etapa.data_prevista ?? ""}
                    className="rounded-md border border-border bg-surface px-2 py-1 text-xs outline-none focus:border-brand"
                  />
                  <BotaoEnviar
                    className="rounded-md border border-border px-2 py-1 text-xs text-ink-muted hover:bg-background"
                  >
                    Ajustar prazo
                  </BotaoEnviar>
                </FormularioNativo>
              </div>
              </div>
            </details>
          );
        })}
      </section>
      <aside aria-label="Informações do negócio" className="min-w-0 space-y-3">
        <section className="v08-card v08-verde rounded-xl border border-border bg-surface shadow-sm">
          <header className="flex items-center gap-2 rounded-t-lg border-b border-border bg-emerald-50/50 px-4 py-3">
            <Wallet size={18} className="text-emerald-800" aria-hidden />
            <h2 className="text-sm font-semibold text-emerald-900">Valores do negócio</h2>
          </header>
          <div className="space-y-3 p-4">
            <div>
              <p className="text-xs font-medium text-ink-muted">{ehFinanciamento ? "Valor do imóvel" : "Valor da venda"}</p>
              <p className="mt-1 break-words text-xl font-bold tabular-nums text-ink">{valorResumo(p.valor_total)}</p>
            </div>
            {ehFinanciamento && <div className="border-t border-border pt-3">
              <p className="text-xs font-medium text-ink-muted">Valor financiado</p>
              <p className="mt-1 break-words text-lg font-bold tabular-nums text-emerald-800">{valorResumo(p.valor_financiado)}</p>
            </div>}
            <AtalhoSecaoProcesso secaoId="comissao-processo" className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-brand hover:underline">Consultar comissões <ChevronDown size={14} aria-hidden /></AtalhoSecaoProcesso>
          </div>
        </section>
        <section className="v08-card v08-marca rounded-xl border border-border bg-surface shadow-sm">
          <header className="flex items-center gap-2 rounded-t-lg border-b border-border bg-brand-soft/35 px-4 py-3">
            <UserRound size={18} className="text-brand" aria-hidden />
            <h2 className="text-sm font-semibold text-brand">Equipe responsável</h2>
          </header>
          <div className="grid min-w-0 gap-3 p-4 min-[420px]:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <Info label="Responsável" value={p.usuarios?.nome} />
            <Info label={p.categoria === "venda" ? "Corretor vendedor" : "Corretor"} value={vendedorExibido} />
            {p.categoria === "venda" && <Info label="Captador" value={captadorExibido} />}
            {ehFinanciamento && <Info label="Banco" value={p.bancos?.nome} />}
          </div>
        </section>
        <details id="dados-processo" className="v08-card v08-azul scroll-mt-20 group rounded-xl border border-border/70 bg-surface shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 min-h-12 rounded-t-lg bg-sky-50/40 px-4 py-3 text-sm font-semibold text-ink hover:bg-sky-50">
            <span className="flex items-center gap-2"><ClipboardList size={17} className="text-sky-700" aria-hidden /> Dados do processo</span>
            <span className="text-xs font-medium text-brand group-open:hidden">Ver detalhes</span>
            <span className="hidden text-xs font-medium text-brand group-open:inline">Ocultar detalhes</span>
          </summary>
          <div className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-3 border-t border-border/70 p-4 min-[420px]:grid-cols-2">
            <Info label="Comprador" value={p.comprador?.nome} />
            {!ehFinanciamento && <Info label="Vendedor" value={p.vendedor?.nome} />}
            <Info label="Imóvel" value={p.imoveis?.endereco} />
            <Info label="Banco" value={p.bancos?.nome} />
            <Info label={p.categoria === "venda" ? "Corretor vendedor" : "Corretor"} value={vendedorExibido} />
            {p.categoria === "venda" && <Info label="Captador" value={captadorExibido} />}
            {p.categoria === "venda" && <Info label="Fonte do lead" value={p.fonte_lead} />}
            {p.categoria === "venda" && <Info label="Obs. da fonte" value={p.fonte_lead_observacoes} />}
            <Info label="Responsável" value={p.usuarios?.nome} />
            <Info label={ehFinanciamento ? "Proposta/contrato" : "Código SAN"} value={ehFinanciamento ? p.numero_proposta_contrato : p.codigo_san} />
            {ehFinanciamento && (
              <>
                <Info
                  label="Valor financiado"
                  value={
                    p.valor_financiado
                      ? `R$ ${Number(p.valor_financiado).toLocaleString("pt-BR")}`
                      : undefined
                  }
                />
                <Info label="Modalidade" value={nomeModalidade(p.modalidade_financiamento)} />
                <Info label="Origem" value={p.origem} />
                <Info label="Indicação" value={p.indicacao?.nome} />
              </>
            )}
            <Info
              label={ehFinanciamento ? "Valor do imóvel" : "Valor"}
              value={p.valor_total ? `R$ ${Number(p.valor_total).toLocaleString("pt-BR")}` : undefined}
            />
            <Info
              label="Data de assinatura"
              value={p.data_assinatura ? format(parseISO(p.data_assinatura), "dd/MM/yyyy", { locale: ptBR }) : undefined}
            />
            <Info
              label="Prazo final do contrato"
              value={
                p.data_final_contrato
                  ? format(parseISO(p.data_final_contrato), "dd/MM/yyyy", { locale: ptBR })
                  : undefined
              }
            />
            <Info
              label="Criado em"
              value={format(parseISO(p.data_criacao), "dd/MM/yyyy", { locale: ptBR })}
            />
          </div>
        </details>
      </aside>
      </div>

      {ehFinanciamento && <ChecklistProcesso processoId={p.id} />}


      {/* Comissão */}
      <details id="comissao-processo" className="v08-card v08-verde scroll-mt-20 group rounded-xl border border-border/70 bg-surface shadow-sm">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-t-lg bg-emerald-50/40 px-4 py-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-emerald-900"><Wallet size={18} aria-hidden /> Comissão</h2>
            <p className="mt-1 text-xs text-ink-muted">
              {(comissoes ?? []).length > 0
                ? `${(comissoes ?? []).length} pagamento${(comissoes ?? []).length === 1 ? "" : "s"} registrado${(comissoes ?? []).length === 1 ? "" : "s"}`
                : "Nenhuma comissão cadastrada"}
            </p>
          </div>
          <span className="text-xs font-semibold text-brand group-open:hidden">Abrir</span>
          <span className="hidden text-xs font-semibold text-brand group-open:inline">Fechar</span>
        </summary>
        <div className="border-t border-border/70 p-4 sm:p-5">
          {p.categoria === "venda"
            ? <ComissoesVenda
                processoId={p.id}
                registros={(comissoes ?? []) as unknown as RegistroComissao[]}
                corretores={corretoresLista ?? []}
                envolvidos={[p.corretor_id, p.captador_id].filter((id): id is string => !!id)}
              />
            : (<div className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Rateio da comissão</p>
              <p className="mt-1 text-xs text-ink-muted">Cadastre um valor para cada pessoa. A soma é apenas demonstrativa e não cria um segundo lançamento no financeiro.</p>
              <p className="mt-3 text-2xl font-bold tabular-nums text-brand">
                {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((comissoes ?? []).filter(c => c.status !== "cancelada").reduce((total, c) => total + Number(c.valor_previsto ?? 0), 0))}
              </p>
              <p className="text-xs text-ink-muted">Total previsto distribuído · {(comissoes ?? []).filter(c => c.status !== "cancelada").length} beneficiário(s)</p>
              {(comissoes ?? []).filter(c => c.status !== "cancelada").map(c => (
                <div key={c.id} className="mt-2 flex justify-between gap-3 border-t border-border/70 pt-2 text-sm">
                  <span>{(c as typeof c & { tipo_beneficiario?: string }).tipo_beneficiario === "sacra" ? "SACRA" : (c as typeof c & { tipo_beneficiario?: string }).tipo_beneficiario === "parceria" ? "PARCERIA" : c.corretores?.nome ?? "Beneficiário não informado"}</span>
                  <span className="font-semibold tabular-nums">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(c.valor_previsto ?? 0))}</span>
                </div>
              ))}
            </div>
            {(comissoes ?? []).map(c => (
              <ComissaoForm key={c.id} processoId={p.id} comissao={c} corretores={corretoresLista ?? []} />
            ))}
            <details className="rounded-xl border border-brand/30 bg-brand-soft/30 p-4" open={(comissoes ?? []).length === 0}>
              <summary className="cursor-pointer text-sm font-semibold text-brand">+ Adicionar pessoa ao rateio</summary>
              <div className="mt-4"><ComissaoForm processoId={p.id} comissao={null} corretores={corretoresLista ?? []} /></div>
            </details>
          </div>)}
        </div>
      </details>

      {!ehFinanciamento && p.categoria === "venda" && (
        <section id="atualizacoes-corretor" className="scroll-mt-20"><AtualizacoesCorretor processoId={p.id} /></section>
      )}
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <PainelDetalheV08 id="comunicacao-processo" titulo="Comentários internos" icone={<MessageSquare size={18} aria-hidden />} tom="marca">
          <p className="text-xs leading-5 text-ink-muted">{ehFinanciamento ? "Observações da equipe sobre o financiamento." : "Observações da equipe. Para comunicar o corretor, use Atualizações ao corretor."}</p>
          <form action={adicionarComentario} className="v08-form flex flex-col gap-2 sm:flex-row">
            <input type="hidden" name="processo_id" value={p.id} />
            <input
              name="texto"
              placeholder="Escreva uma observação..."
              className="min-h-11 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-base outline-none focus:border-brand focus:ring-1 focus:ring-brand sm:text-sm"
            />
            <BotaoEnviar
              className="min-h-11 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Enviar
            </BotaoEnviar>
          </form>
          <ul className="max-h-80 divide-y divide-border/70 overflow-y-auto rounded-lg border border-border/70">
            {(comentarios ?? []).length === 0 ? (
              <li className="p-3 text-sm text-ink-muted">Nenhum comentário ainda.</li>
            ) : (
              (comentarios ?? []).map((c) => {
                const nomeUsuario = (c as unknown as { usuarios: { nome: string } | null }).usuarios?.nome;
                return (
                  <li key={c.id} className="bg-surface p-3 text-sm">
                    <p className="whitespace-pre-wrap break-words text-ink">{c.texto}</p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {nomeUsuario ?? "Sistema"} · {format(parseISO(c.criado_em), "dd/MM HH:mm")}
                    </p>
                  </li>
                );
              })
            )}
          </ul>
        </PainelDetalheV08>

        <PainelDetalheV08 id="historico-processo" titulo="Histórico" icone={<History size={18} aria-hidden />} tom="azul">
          <ul className="max-h-80 divide-y divide-border/70 overflow-y-auto rounded-lg border border-border/70 text-xs">
            {(historico ?? []).length === 0 ? (
              <li className="p-3 text-sm text-ink-muted">Sem movimentações registradas.</li>
            ) : (
              (historico ?? []).map((h) => {
                const nomeUsuario = (h as unknown as { usuarios: { nome: string } | null }).usuarios?.nome;
                return (
                  <li key={h.id} className="flex items-start gap-2 bg-surface p-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-600" />
                    <span className="min-w-0 break-words text-ink-muted">
                      <span className="text-ink">{nomeUsuario ?? "Sistema"}</span> {h.acao}
                      <br />
                      {format(parseISO(h.criado_em), "dd/MM HH:mm")}
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        </PainelDetalheV08>
      </div>

      {/* Personalização de etapas. Fica oculta por padrão para não
          confundir com o acompanhamento normal do processo. */}
      <details className="v08-card v08-ouro group rounded-xl border border-border/60 bg-surface shadow-sm">
        <summary className="v08-form-heading min-h-11 cursor-pointer list-none rounded-t-lg p-4 text-sm font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              className="transition-transform group-open:rotate-90"
            >
              <path
                d="M4 2l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Personalização de etapas
          </span>
        </summary>
        <div className="space-y-3 border-t border-border p-4">
          {etapasPadraoSequencial.length > 0 && (
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
                Sequência do processo
              </p>
              <div className="flex flex-wrap gap-1.5">
                {etapasPadraoSequencial.map((ep) => {
                  const etapaExistente = etapas.find((e) => mesmaEtapa(ep.nome, e.nome) && !e.especial);
                  const aplicada = Boolean(etapaExistente);
                  return (
                    <form key={ep.id} action={alternarEtapaPadrao}>
                      <input type="hidden" name="processo_id" value={p.id} />
                      <input type="hidden" name="nome" value={ep.nome} />
                      <input type="hidden" name="ordem" value={ep.ordem} />
                      <input type="hidden" name="aplicada" value={String(aplicada)} />
                      <input type="hidden" name="especial" value="false" />
                      {etapaExistente && (
                        <input type="hidden" name="etapa_id" value={etapaExistente.id} />
                      )}
                      <BotaoEnviar
                        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                          aplicada
                            ? "border-brand bg-brand/10 font-medium text-brand"
                            : "border-border bg-surface text-ink-muted hover:bg-background"
                        }`}
                      >
                        <span
                          className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                            aplicada ? "border-brand bg-brand text-white" : "border-border-strong"
                          }`}
                        >
                          {aplicada && (
                            <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                              <path
                                d="M2 6.5L4.5 9L10 3"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                        {ep.nome}
                      </BotaoEnviar>
                    </form>
                  );
                })}
              </div>
            </div>
          )}

          {etapasPadraoEspecial.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-800">
                Situação especial (fora da sequência normal)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {etapasPadraoEspecial.map((ep) => {
                  const etapaExistente = etapas.find((e) => e.nome === ep.nome && e.especial);
                  const aplicada = Boolean(etapaExistente);
                  return (
                    <form key={ep.id} action={alternarEtapaPadrao}>
                      <input type="hidden" name="processo_id" value={p.id} />
                      <input type="hidden" name="nome" value={ep.nome} />
                      <input type="hidden" name="ordem" value={ep.ordem} />
                      <input type="hidden" name="aplicada" value={String(aplicada)} />
                      {etapaExistente && (
                        <input type="hidden" name="etapa_id" value={etapaExistente.id} />
                      )}
                      <BotaoEnviar
                        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                          aplicada
                            ? "border-amber-400 bg-amber-100 font-medium text-amber-900"
                            : "border-amber-200 bg-surface text-ink-muted hover:bg-amber-50"
                        }`}
                      >
                        <span
                          className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                            aplicada ? "border-amber-500 bg-amber-500 text-white" : "border-border-strong"
                          }`}
                        >
                          {aplicada && (
                            <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                              <path
                                d="M2 6.5L4.5 9L10 3"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                        {ep.nome}
                      </BotaoEnviar>
                    </form>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </details>

    </div>
  );
}

function ResumoProcesso({
  icon: Icone,
  label,
  value,
  detail,
  tom = "neutro",
  progress,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  tom?: "neutro" | "verde" | "vermelho" | "dourado" | "azul";
  progress?: number;
}) {
  const cores =
    tom === "vermelho"
      ? "bg-rose-50 text-rose-700"
      : tom === "verde"
        ? "bg-emerald-50 text-emerald-700"
        : tom === "dourado" ? "bg-gold-soft text-amber-900" : tom === "azul" ? "bg-sky-50 text-sky-800" : "bg-brand-soft text-brand";
  const faixa = tom === "vermelho" ? "v08-rosa" : tom === "verde" ? "v08-verde" : tom === "dourado" ? "v08-ouro" : tom === "azul" ? "v08-azul" : "v08-marca";

  return (
    <div className={`v08-card ${faixa} flex min-w-0 flex-col rounded-lg border border-border bg-surface p-3 shadow-sm`}>
      <div className="flex items-center gap-2">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cores}`}>
          <Icone size={16} strokeWidth={2} />
        </span>
        <p className="text-xs font-medium text-ink-muted">{label}</p>
      </div>
      <p className="mt-2 break-words text-sm font-bold text-ink" title={value}>{value}</p>
      <p className="mt-0.5 break-words text-xs text-ink-muted" title={detail}>{detail}</p>
      {progress != null && <div role="progressbar" aria-label="Progresso das etapas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="mt-2 h-1.5 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-emerald-600" style={{width: `${progress}%`}} /></div>}
    </div>
  );
}

function valorResumo(valor: number | null | undefined) {
  return valor == null ? "Não informado" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(valor));
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-0.5 break-words text-sm font-medium text-ink">{value || "Não informado"}</p>
    </div>
  );
}

function CampoTexto({
  label,
  name,
  defaultValue,
  listaId,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  listaId?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-ink-muted">{label}</label>
      <input
        name={name}
        defaultValue={defaultValue ?? ""}
        list={listaId}
        className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-brand"
      />
    </div>
  );
}

function ComissaoForm({
  processoId,
  comissao,
  corretores,
}: {
  processoId: string;
  comissao:
    | {
        id: string;
        beneficiario_id: string | null;
        tipo_beneficiario?: string;
        valor_previsto: number | null;
        status: string;
        data_prevista: string | null;
        observacoes: string | null;
      }
    | null;
  corretores: { id: string; nome: string; usuario_id?: string | null }[];
}) {
  return (
    <form
      action={salvarComissao}
      className="grid gap-3 rounded-xl border border-border/60 bg-surface shadow-sm p-5 sm:grid-cols-2"
    >
      <input type="hidden" name="processo_id" value={processoId} />
      {comissao && <input type="hidden" name="comissao_id" value={comissao.id} />}

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-muted">Beneficiário do rateio</label>
        <select name="destinatario_rateio" defaultValue={comissao?.tipo_beneficiario === "sacra" ? "sacra" : comissao?.tipo_beneficiario === "parceria" ? "parceria" : comissao?.beneficiario_id ?? ""} required className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
          <option value="">Selecione</option>
          <option value="sacra">SACRA</option>
          <option value="parceria">PARCERIA</option>
          {corretores.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-muted">Valor previsto (R$)</label>
        <CampoMoeda name="valor_previsto" defaultValue={comissao?.valor_previsto ?? undefined} />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-muted">Status</label>
        <select
          name="status"
          defaultValue={comissao?.status ?? "0% pago"}
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="0% pago">0% pago</option>
          <option value="50% pago">50% pago</option>
          <option value="100% pago">100% pago</option>
          <option value="cancelada">Cancelada</option>
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-muted">
          Prevista pra quando
        </label>
        <input
          name="data_prevista"
          type="date"
          defaultValue={comissao?.data_prevista ?? ""}
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-medium text-ink-muted">
          Observações <span className="text-ink-muted/70">(ex: combinado de pagar na entrega)</span>
        </label>
        <textarea
          name="observacoes"
          defaultValue={comissao?.observacoes ?? ""}
          rows={2}
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand"
        />
      </div>

      <div className="sm:col-span-2">
        <BotaoEnviar
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          {comissao ? "Salvar comissão" : "Adicionar comissão"}
        </BotaoEnviar>
      </div>
    </form>
  );
}
