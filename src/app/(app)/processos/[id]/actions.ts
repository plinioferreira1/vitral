"use server";

import { dadosRegistro } from "@/lib/processos/registro";
import { modalidadeFinanciamento } from "@/lib/processos/modalidade";
import { resolverCorretorEscolhido, validarCorretores } from "@/lib/corretores-servidor";
import { HISTORICO_VGV } from "../../painel-sacra/dados";
import { exigirUsuario } from "@/lib/usuario-atual";
import { ETAPAS_OPCIONAIS, valorEmCentavos } from "@/lib/vendas/lembretes";
import { novoPrazoAoMudarAssinatura, prazoPadraoEtapa } from "@/lib/vendas/prazos";

import { checar, avisar } from "@/lib/aviso";

import { after } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { recalcularDataDependente } from "@/lib/motor-processos";
import { revalidatePath } from "next/cache";
import { parseISO } from "date-fns";
import { hojeISO } from "@/lib/data-br";
import { dataPagamentoValida } from "@/lib/comissoes-venda-pagamento";
import { reconciliarAgendaProcesso, removerEventosDeEtapas, reconciliarAlertaContratoFinal } from "@/lib/google-agenda";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TablesUpdate } from "@/lib/database.types";

async function resolverOuCriar(
  supabase: SupabaseClient,
  tabela: string,
  campoNome: string,
  tenantId: string,
  valorDigitado: string
): Promise<string | null> {
  const nome = valorDigitado.trim();
  if (!nome) return null;

  const { data: existente } = await supabase
    .from(tabela)
    .select("id")
    .eq("tenant_id", tenantId)
    .ilike(campoNome, nome)
    .limit(1)
    .maybeSingle();

  if (existente) return existente.id;

  const { data: criado } = await supabase
    .from(tabela)
    .insert({ tenant_id: tenantId, [campoNome]: nome })
    .select("id")
    .single();

  return criado?.id ?? null;
}

/** Quando a assinatura muda, recalcula prazos padrão (ex.: Trâmites Bancários = +30 dias) das etapas pendentes. */
async function sincronizarPrazosPorAssinatura(supabase: SupabaseClient, processoId: string, anterior: string | null, nova: string | null) {
  if (anterior === nova) return;
  const { data: etapas } = await supabase.from("etapas").select("id, nome, data_prevista").eq("processo_id", processoId).neq("status", "concluida");
  for (const e of etapas ?? []) {
    const novo = novoPrazoAoMudarAssinatura(e.nome, e.data_prevista, anterior, nova);
    if (novo !== undefined) await checar(supabase.from("etapas").update({ data_prevista: novo }).eq("id", e.id), "atualizar o prazo");
  }
}

export async function salvarOrdemEtapas(processoId: string, etapaIdsEmOrdem: string[]) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  if (!processoId || etapaIdsEmOrdem.length === 0) return;

  await Promise.all(
    etapaIdsEmOrdem.map((etapaId, indice) =>
      supabase
        .from("etapas")
        .update({ ordem: indice + 1 })
        .eq("id", etapaId)
        .eq("processo_id", processoId)
    )
  );

  revalidatePath(`/processos/${processoId}`);
}

export async function concluirEtapa(formData: FormData) {
  const supabase = await createClient();
  const sessao = await exigirUsuario();
  if (!sessao) return;
  const { user } = sessao;

  const etapaId = String(formData.get("etapa_id") ?? "");
  const processoId = String(formData.get("processo_id") ?? "");
  const dataRealizada =
    String(formData.get("data_realizada") ?? "") || hojeISO();

  // 1ª rodada (em paralelo): nome da etapa, conclusão dela, etapas que
  // dependem desta e status atual do processo.
  const [{ data: etapa }, , { data: dependentes }, { data: processoAtual }] = await Promise.all([
    supabase.from("etapas").select("id, nome").eq("id", etapaId).single(),
    checar(
      supabase
        .from("etapas")
        .update({ status: "concluida", data_realizada: dataRealizada })
        .eq("id", etapaId),
      "concluir a etapa"
    ),
    supabase
      .from("etapas")
      .select("id, modelo_etapa_id")
      .eq("etapa_dependencia_id", etapaId)
      .eq("status", "pendente"),
    supabase.from("processos").select("status").eq("id", processoId).single(),
  ]);

  // Recalcula em cascata as etapas que dependem desta, usando a regra
  // do modelo de origem (dias_offset a partir da data_realizada real,
  // não da prevista) — é o que evita "esconder" atraso propagado.
  const deps = (dependentes ?? []).filter((d) => d.modelo_etapa_id);
  const modeloIds = [...new Set(deps.map((d) => d.modelo_etapa_id as string))];
  const verificarConclusao = !!processoAtual && processoAtual.status !== "concluido";

  // 2ª rodada (em paralelo): histórico, regras dos modelos (numa única
  // consulta, não uma por etapa) e o status de todas as etapas.
  const [, { data: modelos }, { data: todasEtapas }] = await Promise.all([
    checar(
      supabase.from("historico").insert({
        processo_id: processoId,
        etapa_id: etapaId,
        usuario_id: user.id,
        acao: "concluiu a etapa",
        detalhe: { etapa: etapa?.nome, data_realizada: dataRealizada },
      }),
      "registrar o histórico"
    ),
    modeloIds.length > 0
      ? supabase.from("modelos_etapa").select("id, dias_offset, tipo_regra_data").in("id", modeloIds)
      : Promise.resolve({ data: [] as { id: string; dias_offset: number; tipo_regra_data: string }[] }),
    verificarConclusao
      ? supabase.from("etapas").select("status").eq("processo_id", processoId)
      : Promise.resolve({ data: null as { status: string }[] | null }),
  ]);

  const modeloPorId = new Map((modelos ?? []).map((m) => [m.id, m]));
  await Promise.all(
    deps.map((dep) => {
      const modeloEtapa = modeloPorId.get(dep.modelo_etapa_id as string);
      if (modeloEtapa?.tipo_regra_data !== "relativa_etapa_anterior") return null;
      const novaData = recalcularDataDependente(parseISO(dataRealizada), modeloEtapa.dias_offset);
      return checar(
        supabase.from("etapas").update({ data_prevista: novaData }).eq("id", dep.id),
        "recalcular as etapas seguintes"
      );
    })
  );

  // Sincroniza o Google Agenda depois de responder — a tela não espera.
  after(() => reconciliarAgendaProcesso(supabase, processoId));

  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/");
  revalidatePath("/calendario");

  // Se essa era a última etapa pendente do processo (contando
  // sequenciais e especiais — uma especial ativa e pendente, tipo
  // "Em Processo Judicial", bloqueia a conclusão), o processo passa
  // pra "concluído" sozinho.
  if (verificarConclusao) {
    const todasConcluidas =
      (todasEtapas?.length ?? 0) > 0 && todasEtapas!.every((e) => e.status === "concluida");

    if (todasConcluidas) {
      await checar(supabase.from("processos").update({ status: "concluido" }).eq("id", processoId), "atualizar");
      after(() => reconciliarAlertaContratoFinal(supabase, processoId));
      revalidatePath(`/processos/${processoId}`);
      revalidatePath("/vendas");
  revalidatePath("/vendas/fontes-leads");
  revalidatePath("/painel-sacra");
      revalidatePath("/financiamentos");
    }
  }
}

export async function reabrirEtapa(formData: FormData) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  const etapaId = String(formData.get("etapa_id") ?? "");
  const processoId = String(formData.get("processo_id") ?? "");

  await checar(supabase
    .from("etapas")
    .update({ status: "pendente", data_realizada: null })
    .eq("id", etapaId), "atualizar");

  // Se o processo já tinha sido dado como concluído, reabrir uma
  // etapa desfaz isso — volta a aparecer na lista principal.
  const { data: processoAtual } = await supabase
    .from("processos")
    .select("status")
    .eq("id", processoId)
    .single();

  if (processoAtual?.status === "concluido") {
    await checar(supabase.from("processos").update({ status: "ativo" }).eq("id", processoId), "atualizar");
    after(() => reconciliarAlertaContratoFinal(supabase, processoId));
    revalidatePath("/vendas");
  revalidatePath("/painel-sacra");
      revalidatePath("/financiamentos");
  }

  after(() => reconciliarAgendaProcesso(supabase, processoId));

  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/");
  revalidatePath("/calendario");
}

export async function salvarDatasContrato(formData: FormData) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  const processoId = String(formData.get("processo_id") ?? "");
  const dataAssinatura = String(formData.get("data_assinatura") ?? "");
  const dataFinalContrato = String(formData.get("data_final_contrato") ?? "");
  const { data: anterior } = await supabase.from("processos").select("data_assinatura").eq("id", processoId).maybeSingle();

  await checar(supabase
    .from("processos")
    .update({
      data_assinatura: dataAssinatura || null,
      data_final_contrato: dataFinalContrato || null,
    })
    .eq("id", processoId), "atualizar");
  await sincronizarPrazosPorAssinatura(supabase, processoId, anterior?.data_assinatura ?? null, dataAssinatura || null);

  after(() => reconciliarAlertaContratoFinal(supabase, processoId));
  after(() => reconciliarAgendaProcesso(supabase, processoId));

  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/vendas");
  revalidatePath("/painel-sacra");
  revalidatePath("/financiamentos");
  revalidatePath("/financeiro/comissoes-financiamento");
}

export async function alterarDataPrevista(formData: FormData) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  const etapaId = String(formData.get("etapa_id") ?? "");
  const processoId = String(formData.get("processo_id") ?? "");
  const novaData = String(formData.get("data_prevista") ?? "");

  await checar(supabase.from("etapas").update({ data_prevista: novaData || null }).eq("id", etapaId), "atualizar");

  after(() => reconciliarAgendaProcesso(supabase, processoId));

  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/");
  revalidatePath("/calendario");
}

export async function salvarNumeroRegistro(formData: FormData) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  const etapaId = String(formData.get("etapa_id") ?? "");
  const processoId = String(formData.get("processo_id") ?? "");
  const dados = dadosRegistro(formData);
  if (!dados) {
    await avisar("erro", "Confira o cartório e o protocolo de acesso.");
    return;
  }

  // Não passe o erro bruto para o log: ele pode conter o protocolo de acesso.
  const { data, error } = await supabase.from("etapas").update(dados)
    .eq("id", etapaId).eq("processo_id", processoId)
    .in("nome", ["Registro", "Conclusão do Registro"]).select("id").maybeSingle();
  if (error || !data) {
    await avisar("erro", "Não foi possível salvar os dados do registro.");
    return;
  }
  await avisar("sucesso", "Dados do registro salvos.");

  revalidatePath(`/processos/${processoId}`);
}

/** Valor da etapa (ex.: Pagamento de Intermediária). O campo com máscara envia "50000.00". */
export async function salvarValorEtapa(formData: FormData) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  const etapaId = String(formData.get("etapa_id") ?? "");
  const processoId = String(formData.get("processo_id") ?? "");
  const centavos = valorEmCentavos(formData.get("valor"));
  if (centavos === undefined) {
    await avisar("erro", "Valor inválido. Digite só números (ex.: 50.000,00).");
    return;
  }
  if (await checar(supabase.from("etapas").update({ valor_centavos: centavos }).eq("id", etapaId), "salvar o valor")) {
    await avisar("sucesso", centavos === null ? "Valor removido." : "Valor da intermediária salvo.");
  }
  revalidatePath(`/processos/${processoId}`);
}

export async function salvarEnderecoImovel(formData: FormData) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  const imovelId = String(formData.get("imovel_id") ?? "");
  const processoId = String(formData.get("processo_id") ?? "");
  const endereco = String(formData.get("endereco") ?? "").trim();

  if (!imovelId || !endereco) return;

  await checar(supabase.from("imoveis").update({ endereco }).eq("id", imovelId), "atualizar");

  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/vendas");
  revalidatePath("/painel-sacra");
  revalidatePath("/financiamentos");
  revalidatePath("/");
}

export async function salvarCodigoSanProcesso(formData: FormData) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  const processoId = String(formData.get("processo_id") ?? "");
  const codigoSan = String(formData.get("codigo_san") ?? "").trim() || null;

  if (!processoId) return;

  await checar(supabase.from("processos").update({ codigo_san: codigoSan }).eq("id", processoId), "atualizar");

  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/vendas");
  revalidatePath("/painel-sacra");
  revalidatePath("/financiamentos");
  revalidatePath("/financeiro/comissoes-financiamento");
}

export async function salvarNumeroPropostaContratoProcesso(formData: FormData) {
  const sessao = await exigirUsuario();
  if (!sessao) return;
  const processoId = String(formData.get("processo_id") ?? "");
  const numero = String(formData.get("numero_proposta_contrato") ?? "").trim();
  if (!processoId) return;
  if (numero.length > 120) {
    await avisar("erro", "O número da proposta/contrato deve ter até 120 caracteres.");
    return;
  }
  const supabase = await createClient();
  const salvo = await checar(supabase.from("processos").update({ numero_proposta_contrato: numero || null }).eq("id", processoId).eq("tenant_id", sessao.tenantId).eq("categoria", "financiamento").select("id").single(), "atualizar o número da proposta/contrato");
  if (!salvo) return;
  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/financiamentos");
}

export async function salvarDadosProcesso(formData: FormData) {
  if (!(await exigirUsuario())) return;
  const supabase = await createClient();
  const processoId = String(formData.get("processo_id") ?? "");
  if (!processoId) return;

  const { data: existente } = await supabase
    .from("processos")
    .select("tenant_id, categoria, comprador_id, vendedor_id, imovel_id, corretor_id, captador_id, participacao_vgv_revisada, data_assinatura")
    .eq("id", processoId)
    .single();

  if (!existente) return;
  const tenantId = existente.tenant_id as string;
  const ehFinanciamento = existente.categoria === "financiamento";

  const campo = (nome: string) => String(formData.get(nome) ?? "").trim() || null;

  const historico = !existente.participacao_vgv_revisada ? HISTORICO_VGV.find(h => h.processoId === processoId)?.participantesIds : undefined;
  const corretorAtual = existente.corretor_id ?? historico?.[(historico?.length ?? 1) - 1] ?? null;
  const captadorAtual = existente.captador_id ?? historico?.[0] ?? null;
  const corretorId = formData.has("corretor_id") ? campo("corretor_id") : corretorAtual;
  const captadorId = formData.has("captador_id") ? campo("captador_id") : captadorAtual;
  if (!formData.has("corretor_id")) { await avisar("erro", "Atualize a página e selecione os corretores novamente."); return; }
  const erroCorretores = await validarCorretores(supabase, tenantId, [{ id: corretorId, atual: corretorAtual }, ...(existente.categoria === "venda" ? [{ id: captadorId, atual: captadorAtual }] : [])]);
  if (erroCorretores) { await avisar("erro", erroCorretores); return; }

  // Indicação (financiamento): escolhida na lista ou "Cadastrar novo" explícito.
  // Resolvida antes de qualquer gravação, para um nome recusado não salvar pela metade.
  const informouIndicacao = formData.has("indicacao_id") || formData.has("indicacao_novo");
  let indicacaoId: string | null = null;
  if (ehFinanciamento && informouIndicacao) {
    const r = await resolverCorretorEscolhido(supabase, tenantId, { id: campo("indicacao_id"), novo: campo("indicacao_novo") });
    if ("erro" in r) { await avisar("erro", r.erro); return; }
    indicacaoId = r.id;
  }

  // Comprador
  const compradorNome = campo("comprador_nome");
  if (compradorNome && existente.comprador_id) {
    await checar(supabase
      .from("clientes")
      .update({ nome: compradorNome, telefone: campo("comprador_telefone") })
      .eq("id", existente.comprador_id), "atualizar");
  }

  // Vendedor (só faz sentido em venda)
  const vendedorNome = campo("vendedor_nome");
  if (!ehFinanciamento && vendedorNome && existente.vendedor_id) {
    await checar(supabase
      .from("clientes")
      .update({ nome: vendedorNome, telefone: campo("vendedor_telefone") })
      .eq("id", existente.vendedor_id), "atualizar");
  }

  // Imóvel
  const enderecoImovel = campo("imovel_endereco");
  if (enderecoImovel && existente.imovel_id) {
    await checar(supabase.from("imoveis").update({ endereco: enderecoImovel }).eq("id", existente.imovel_id), "atualizar");
  }

  // Banco continua aceitando nome digitado; equipe e indicação vêm por ID.
  const bancoId = await resolverOuCriar(supabase, "bancos", "nome", tenantId, campo("banco_nome") ?? "");

  // Responsável — escolhido na lista (id); o nome digitado fica só como compatibilidade
  let responsavelId: string | null = null;
  const responsavelEscolhido = campo("responsavel_id");
  const responsavelNome = campo("responsavel_nome");
  if (responsavelEscolhido) {
    const { data: usuarioEscolhido } = await supabase
      .from("usuarios")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("id", responsavelEscolhido)
      .maybeSingle();
    responsavelId = usuarioEscolhido?.id ?? null;
  } else if (responsavelNome) {
    const { data: usuarioEncontrado } = await supabase
      .from("usuarios")
      .select("id")
      .eq("tenant_id", tenantId)
      .ilike("nome", responsavelNome)
      .limit(1)
      .maybeSingle();
    responsavelId = usuarioEncontrado?.id ?? null;
  }

  const dadosProcesso: TablesUpdate<"processos"> = {
    codigo_san: campo("codigo_san"),
    valor_total: formData.get("valor_total") ? Number(formData.get("valor_total")) : null,
    data_assinatura: campo("data_assinatura"),
    data_final_contrato: campo("data_final_contrato"),
  };
  if (existente.categoria === "venda" && formData.has("captador_id")) {
    dadosProcesso.participacao_vgv_revisada = true;
    dadosProcesso.captador_id = captadorId;
  }
  if (bancoId) dadosProcesso.banco_id = bancoId;
  dadosProcesso.corretor_id = corretorId;
  if (responsavelId) dadosProcesso.responsavel_id = responsavelId;
  if (ehFinanciamento) {
    if (formData.has("numero_proposta_contrato")) dadosProcesso.numero_proposta_contrato = campo("numero_proposta_contrato");
    // "Sem indicação" na lista limpa o campo.
    if (informouIndicacao) dadosProcesso.indicacao_id = indicacaoId;
    dadosProcesso.valor_financiado = formData.get("valor_financiado")
      ? Number(formData.get("valor_financiado"))
      : null;
    dadosProcesso.origem = campo("origem");
    if (formData.has("modalidade_financiamento")) dadosProcesso.modalidade_financiamento = modalidadeFinanciamento(formData.get("modalidade_financiamento"));
  }

  if (existente.categoria === "venda" && formData.has("fonte_lead")) {
    const fonte = campo("fonte_lead");
    const observacoes = campo("fonte_lead_observacoes");
    const mesVenda = campo("mes_venda");
    if ((fonte?.length ?? 0) > 100 || (observacoes?.length ?? 0) > 500 || (mesVenda && !/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(mesVenda))) {
      await avisar("erro", "Confira os campos de fonte do lead.");
      return;
    }
    Object.assign(dadosProcesso, { fonte_lead: fonte, fonte_lead_observacoes: observacoes, mes_venda: mesVenda });
  }
  await checar(supabase.from("processos").update(dadosProcesso).eq("id", processoId), "atualizar");
  await sincronizarPrazosPorAssinatura(supabase, processoId, existente.data_assinatura ?? null, dadosProcesso.data_assinatura ?? null);

  after(() => reconciliarAgendaProcesso(supabase, processoId));
  after(() => reconciliarAlertaContratoFinal(supabase, processoId));

  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/vendas");
  revalidatePath("/painel-sacra");
  revalidatePath("/financiamentos");
  revalidatePath("/minhas-vendas");
  revalidatePath(`/minhas-vendas/${processoId}`);
  revalidatePath("/");
}

export async function alternarChecklistItem(formData: FormData) {
  const supabase = await createClient();
  const sessao = await exigirUsuario();
  if (!sessao) return;
  const { user } = sessao;

  const itemId = String(formData.get("item_id") ?? "");
  const processoId = String(formData.get("processo_id") ?? "");
  const concluidoAtual = formData.get("concluido_atual") === "true";

  await checar(supabase
    .from("checklist_itens")
    .update({
      concluido: !concluidoAtual,
      concluido_por: !concluidoAtual ? (user?.id ?? null) : null,
      concluido_em: !concluidoAtual ? new Date().toISOString() : null,
    })
    .eq("id", itemId), "atualizar");

  revalidatePath(`/processos/${processoId}`);
}

export async function alternarEtapaPadrao(formData: FormData) {
  const supabase = await createClient();
  const sessao = await exigirUsuario();
  if (!sessao) return;
  const { user } = sessao;

  const processoId = String(formData.get("processo_id") ?? "");
  const nome = String(formData.get("nome") ?? "");
  const ordemCatalogo = Number(formData.get("ordem") ?? "0");
  const aplicada = formData.get("aplicada") === "true";
  const etapaId = String(formData.get("etapa_id") ?? "") || null;

  if (aplicada && etapaId) {
    // já existe -> remove (destrava a etapa desse processo)
    await removerEventosDeEtapas(supabase, [etapaId]);
    await checar(supabase.from("etapas").delete().eq("id", etapaId), "excluir");
  } else if (!aplicada) {
    const especial = formData.get("especial") !== "false";
    if (!especial) {
      // Etapa da sequência ligada depois (ex.: Pagamento de Intermediária): abre espaço
      // na ordem deste processo para ela entrar no lugar certo da linha do tempo.
      const { data: seguintes } = await supabase
        .from("etapas")
        .select("id, ordem")
        .eq("processo_id", processoId)
        .eq("especial", false)
        .gte("ordem", ordemCatalogo)
        .order("ordem", { ascending: false });
      for (const e of seguintes ?? []) {
        await checar(supabase.from("etapas").update({ ordem: e.ordem + 1 }).eq("id", e.id), "reordenar");
      }
    }
    const { data: proc } = await supabase.from("processos").select("data_assinatura").eq("id", processoId).maybeSingle();
    await checar(supabase.from("etapas").insert({
      processo_id: processoId,
      nome,
      responsavel_id: user?.id ?? null,
      status: "pendente",
      ordem: ordemCatalogo,
      especial,
      data_prevista: prazoPadraoEtapa(nome, proc?.data_assinatura),
    }), "salvar");
  }

  after(() => reconciliarAgendaProcesso(supabase, processoId));

  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/");
  revalidatePath("/calendario");
}

export async function salvarComissao(formData: FormData) {
  const sessao = await exigirUsuario();
  if (!sessao?.usuario?.tenant_id) return;
  const supabase = await createClient();
  const processoId = String(formData.get("processo_id") ?? "");
  const comissaoId = String(formData.get("comissao_id") ?? "") || null;
  const destinatario = String(formData.get("destinatario_rateio") ?? "");
  const tipoBeneficiario = destinatario === "sacra" || destinatario === "parceria" ? destinatario : destinatario === "externo" ? "externo" : "corretor";
  const beneficiarioId = tipoBeneficiario === "corretor" ? destinatario || null : null;
  const beneficiarioNome = tipoBeneficiario === "externo" ? String(formData.get("beneficiario_externo") ?? "").trim() : null;
  const valorPrevisto = Number(formData.get("valor_previsto") ?? "");
  const status = String(formData.get("status") ?? "0% pago");
  const dataPrevista = String(formData.get("data_prevista") ?? "") || null;
  const dataRecebidaDigitada = String(formData.get("data_recebida") ?? "").trim();
  const valorRecebidoDigitado = String(formData.get("valor_recebido") ?? "").trim();
  const confirmarRetificacao = formData.get("confirmar_retificacao") === "sim";
  const observacoes = String(formData.get("observacoes") ?? "").trim() || null;
  const situacoes = ["0% pago", "50% pago", "parcialmente pago", "100% pago", "cancelada"];

  if (!destinatario || !situacoes.includes(status) ||
      !Number.isFinite(valorPrevisto) || valorPrevisto <= 0 || valorPrevisto > 999999999 ||
      (tipoBeneficiario === "externo" && (!beneficiarioNome || beneficiarioNome.length < 2 || beneficiarioNome.length > 120)) ||
      (dataPrevista && !dataPagamentoValida(dataPrevista)) || (observacoes?.length ?? 0) > 500) {
    await avisar("erro", "Confira beneficiário, valor, situação e datas da comissão.");
    return;
  }
  const tenantId = sessao.usuario.tenant_id;
  const { data: processo } = await supabase.from("processos")
    .select("id,categoria").eq("id", processoId).eq("tenant_id", tenantId).maybeSingle();
  if (!processo) { await avisar("erro", "Processo não encontrado."); return; }
  const { data: anterior, error: erroConsulta } = comissaoId
    ? await supabase.from("comissoes")
        .select("id,status,beneficiario_id,valor_previsto,valor_recebido,data_recebida")
        .eq("id", comissaoId).eq("processo_id", processoId).maybeSingle()
    : { data: null, error: null };
  if (erroConsulta || (comissaoId && !anterior)) {
    await avisar("erro", "Comissão não encontrada neste processo."); return;
  }
  const erroCorretor = tipoBeneficiario === "corretor"
    ? await validarCorretores(supabase, tenantId, [{ id: beneficiarioId, atual: anterior?.beneficiario_id }])
    : null;
  if (erroCorretor) { await avisar("erro", erroCorretor); return; }

  if (Number(anterior?.valor_recebido ?? 0) > valorPrevisto) {
    await avisar("erro", "O valor previsto não pode ficar abaixo do valor efetivamente recebido.");
    return;
  }
  const mudandoStatus = !!anterior && anterior.status !== status;
  const antesQuitada = anterior?.status === "100% pago";
  if (processo.categoria === "venda" && status === "100% pago" && !antesQuitada && !confirmarRetificacao) {
    await avisar("erro", "Para quitar, registre o recebimento real no campo abaixo da parcela.");
    return;
  }
  if (anterior?.status === "parcialmente pago" && mudandoStatus && !confirmarRetificacao) {
    await avisar("erro", "O pagamento parcial só pode ser concluído registrando o saldo restante. Alterações manuais exigem retificação expressa.");
    return;
  }
  // Não permitir que o valor previsto de uma parcela paga seja alterado por acidente.
  if (anterior && (anterior.valor_recebido ?? 0) > 0 &&
      Math.round(Number(anterior.valor_previsto ?? 0) * 100) !== Math.round(valorPrevisto * 100) &&
      !confirmarRetificacao) {
    await avisar("erro", "Esta comissão já tem recebimento registrado. Confirme a retificação para alterar o valor previsto.");
    return;
  }
  // Alterar previsão/observações não pode reescrever data e valor de um pagamento já efetuado.
  let valorRecebido: number | null = anterior?.valor_recebido ?? null;
  let dataRecebida: string | null = anterior?.data_recebida ?? null;
  const solicitouRetificacao = confirmarRetificacao &&
    (!!dataRecebidaDigitada || !!valorRecebidoDigitado || (antesQuitada && mudandoStatus));

  if (antesQuitada && mudandoStatus && !confirmarRetificacao) {
    await avisar("erro", "Para alterar uma comissão já quitada, confirme a retificação do pagamento.");
    return;
  }

  if (status === "100% pago" && (!antesQuitada || solicitouRetificacao)) {
    // No novo fluxo de vendas a data e o valor realmente recebidos são explícitos;
    // não se deve presumir que a comissão entrou na conta só pela data de edição.
    if (processo.categoria === "venda") {
      if (!dataPagamentoValida(dataRecebidaDigitada) ||
          !valorRecebidoDigitado || !Number.isFinite(Number(valorRecebidoDigitado)) ||
          Number(valorRecebidoDigitado) <= 0 || Number(valorRecebidoDigitado) > valorPrevisto) {
        await avisar("erro", "Informe a data e o valor efetivamente recebidos para confirmar a quitação.");
        return;
      }
      if (Math.round(Number(valorRecebidoDigitado) * 100) !== Math.round(valorPrevisto * 100)) {
        await avisar("erro", "O valor recebido deve igualar o valor da parcela para marcá-la como quitada.");
        return;
      }
      valorRecebido = Number(valorRecebidoDigitado);
      dataRecebida = dataRecebidaDigitada;
    } else {
      // Compatibilidade com formulários legados de financiamento.
      valorRecebido = Number(valorRecebidoDigitado || valorPrevisto);
      dataRecebida = dataRecebidaDigitada || (antesQuitada ? anterior?.data_recebida : null) || hojeISO();
    }
  } else if (antesQuitada && mudandoStatus && confirmarRetificacao) {
    // Retificação expressa: o histórico da operação anterior ficará preservado no log.
    valorRecebido = null;
    dataRecebida = null;
  } else if (status === "0% pago" && anterior?.status !== "0% pago") {
    if (!confirmarRetificacao && (anterior?.valor_recebido ?? 0) > 0) {
      await avisar("erro", "O lançamento possui recebimento; marque a confirmação para corrigir.");
      return;
    }
    if (confirmarRetificacao) { valorRecebido = null; dataRecebida = null; }
  }

  const campos = {
    beneficiario_id: beneficiarioId,
    tipo_beneficiario: tipoBeneficiario,
    beneficiario_nome: beneficiarioNome,
    valor_previsto: valorPrevisto,
    status, data_prevista: dataPrevista, observacoes,
    valor_recebido: valorRecebido, data_recebida: dataRecebida,
  };
  if (comissaoId) {
    const { error } = await supabase.from("comissoes").update(campos)
      .eq("id", comissaoId).eq("processo_id", processoId);
    if (error) { await avisar("erro", "Não foi possível atualizar a comissão: " + error.message); return; }
  } else {
    const { error } = await supabase.from("comissoes").insert({ processo_id: processoId, ...campos });
    if (error) { await avisar("erro", "Não foi possível cadastrar a comissão: " + error.message); return; }
  }

  // A operação anterior fica legível no histórico quando há mudança de quitação.
  if (anterior && (mudandoStatus || anterior.valor_recebido !== valorRecebido || anterior.data_recebida !== dataRecebida)) {
    const { error: erroHistorico } = await supabase.from("historico").insert({
      processo_id: processoId,
      usuario_id: sessao.user?.id ?? null,
      acao: "retificação de pagamento de comissão",
      detalhe: {
        comissao_id: comissaoId,
        situacao_anterior: anterior.status,
        situacao_atual: status,
        valor_recebido_anterior: anterior.valor_recebido,
        data_recebida_anterior: anterior.data_recebida,
        valor_recebido_atual: valorRecebido,
        data_recebida_atual: dataRecebida,
        confirmacao_explicita: confirmarRetificacao,
      },
    });
    if (erroHistorico) console.error("Não foi possível registrar histórico da retificação:", erroHistorico.message);
  }
  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/painel-sacra");
  revalidatePath("/minhas-vendas");
  revalidatePath(`/minhas-vendas/${processoId}`);
  await avisar("sucesso", "Comissão atualizada sem alterar recebimentos anteriores indevidamente.");
}


/** Recebimento real e auditável, com validação atômica no PostgreSQL. */
export async function registrarPagamentoComissao(formData: FormData) {
  const sessao = await exigirUsuario(["diretor", "gerente"]);
  if (!sessao?.usuario?.tenant_id) return;
  const processoId = String(formData.get("processo_id") ?? "");
  const comissaoId = String(formData.get("comissao_id") ?? "");
  const valorTexto = String(formData.get("valor_recebimento") ?? "").trim();
  const valor = Number(valorTexto);
  const data = String(formData.get("data_recebimento") ?? "").trim();
  const observacao = String(formData.get("observacao_recebimento") ?? "").trim();
  if (!/^[a-f0-9-]{36}$/i.test(processoId) || !/^[a-f0-9-]{36}$/i.test(comissaoId)
      || !valorTexto || !Number.isFinite(valor) || valor <= 0 || valor > 999999999
      || !dataPagamentoValida(data) || observacao.length > 500) {
    await avisar("erro", "Confira o valor e a data efetivamente recebidos."); return;
  }
  const supabase = await createClient();
  const { data: processo } = await supabase.from("processos")
    .select("id").eq("id", processoId).eq("tenant_id", sessao.usuario.tenant_id)
    .eq("categoria", "venda").maybeSingle();
  if (!processo) { await avisar("erro", "Contrato de venda não encontrado."); return; }
  const { data: comissao } = await supabase.from("comissoes")
    .select("id").eq("id", comissaoId).eq("processo_id", processoId).maybeSingle();
  if (!comissao) { await avisar("erro", "Parcela não encontrada nesta venda."); return; }

  const { error } = await supabase.rpc("registrar_recebimento_comissao", {
    p_comissao_id: comissaoId, p_valor: valor, p_data: data, p_observacao: observacao || undefined,
  });
  if (error) {
    // Não expor detalhes internos do SQL além das validações conhecidas.
    const mensagem = error.message;
    const conhecida = [
      "Comissão quitada ou cancelada", "Pagamento legado incompleto",
      "O pagamento excede", "Confira o valor", "Você não tem permissão",
    ].some(t => mensagem.includes(t));
    await avisar("erro", conhecida ? mensagem : "Não foi possível registrar o recebimento. Confira os dados e tente novamente.");
    return;
  }
  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/painel-sacra");
  revalidatePath("/minhas-vendas");
  revalidatePath(`/minhas-vendas/${processoId}`);
  await avisar("sucesso", "Recebimento registrado e saldo atualizado. O histórico foi preservado.");
}

/** Cria uma distribuição de comissão em uma só operação, com 1 a 24 parcelas.
 * Cada parcela é um registro independente para preservar relatórios existentes.
 */
export async function criarPlanoComissao(formData: FormData) {
  const sessao = await exigirUsuario();
  if (!sessao?.usuario?.tenant_id) return;
  const processoId = String(formData.get("processo_id") ?? "");
  const destinatario = String(formData.get("destinatario_rateio") ?? "");
  const nomeExterno = String(formData.get("beneficiario_externo") ?? "").trim().replace(/\s+/g, " ");
  const total = Number(formData.get("valor_total"));
  const quantidade = Number(formData.get("quantidade_parcelas"));
  const valores = formData.getAll("parcela_valor").map(v => Number(v));
  const datas = formData.getAll("parcela_data").map(v => String(v));
  const observacoes = String(formData.get("observacoes") ?? "").trim();
  const tipo = destinatario === "sacra" || destinatario === "parceria" ? destinatario : destinatario === "externo" ? "externo" : "corretor";
  const corretorId = tipo === "corretor" ? destinatario : null;

  if (!destinatario || !Number.isInteger(quantidade) || quantidade < 1 || quantidade > 24
      || !Number.isFinite(total) || total <= 0 || total > 999999999
      || valores.length !== quantidade || datas.length !== quantidade || observacoes.length > 500) {
    await avisar("erro", "Confira beneficiário, total e quantidade de parcelas."); return;
  }
  if (tipo === "externo" && (nomeExterno.length < 2 || nomeExterno.length > 120)) {
    await avisar("erro", "Informe o nome do beneficiário externo."); return;
  }
  if (valores.some(v => !Number.isFinite(v) || v <= 0 || v > 999999999)
      || valores.reduce((s, v) => s + Math.round(v * 100), 0) !== Math.round(total * 100)) {
    await avisar("erro", "A soma das parcelas precisa ser igual ao total da comissão."); return;
  }
  if (datas.some(d => d && !dataPagamentoValida(d)) || (quantidade > 1 && datas.some(d => !d))) {
    await avisar("erro", "Informe datas válidas para todas as parcelas."); return;
  }
  const supabase = await createClient();
  const tenantId = sessao.usuario.tenant_id;
  const { data: processo, error: erroProcesso } = await supabase.from("processos")
    .select("id").eq("id", processoId).eq("tenant_id", tenantId).eq("categoria", "venda").maybeSingle();
  if (erroProcesso || !processo) { await avisar("erro", "Contrato de venda não encontrado."); return; }
  if (tipo === "corretor") {
    const erro = await validarCorretores(supabase, tenantId, [{ id: corretorId, atual: null }]);
    if (erro) { await avisar("erro", erro); return; }
  }
  const grupoId = crypto.randomUUID();
  const { error } = await supabase.from("comissoes").insert(valores.map((valor, i) => ({
    processo_id: processoId,
    tipo_beneficiario: tipo,
    beneficiario_id: corretorId,
    beneficiario_nome: tipo === "externo" ? nomeExterno : null,
    grupo_rateio: grupoId,
    parcela_numero: i + 1,
    parcela_total: quantidade,
    valor_previsto: Math.round(valor * 100) / 100,
    data_prevista: datas[i] || null,
    observacoes: observacoes || null,
    status: "0% pago",
  })));
  if (error) { await avisar("erro", "Não foi possível salvar o parcelamento: " + error.message); return; }
  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/painel-sacra");
  revalidatePath("/minhas-vendas");
  revalidatePath(`/minhas-vendas/${processoId}`);
  await avisar("sucesso", quantidade === 1 ? "Comissão à vista cadastrada." : `Comissão distribuída em ${quantidade} parcelas.`);
}

export async function adicionarComentario(formData: FormData) {
  const supabase = await createClient();
  const sessao = await exigirUsuario();
  if (!sessao) return;
  const { user } = sessao;

  const processoId = String(formData.get("processo_id") ?? "");
  const etapaId = String(formData.get("etapa_id") ?? "") || null;
  const texto = String(formData.get("texto") ?? "").trim();

  if (!texto) return;

  await checar(supabase.from("comentarios").insert({
    processo_id: processoId,
    etapa_id: etapaId,
    usuario_id: user.id,
    texto,
  }), "salvar");

  revalidatePath(`/processos/${processoId}`);
}

/**
 * Cria a linha do tempo padrão (etapas da sequência do catálogo) num processo
 * que ainda não tem nenhuma — ex.: vendas pré-cadastradas. Etapas opcionais,
 * como "Pagamento de Intermediária", ficam de fora: são ligadas uma a uma em
 * "Personalização de etapas".
 */
export async function criarLinhaTempoPadrao(formData: FormData) {
  const sessao = await exigirUsuario();
  if (!sessao) return;
  const supabase = await createClient();
  const processoId = String(formData.get("processo_id") ?? "");
  const { data: processo } = await supabase.from("processos").select("id, categoria, responsavel_id, data_assinatura").eq("id", processoId).maybeSingle();
  if (!processo) {
    await avisar("erro", "Processo não encontrado ou sem acesso.");
    return;
  }
  const { count } = await supabase.from("etapas").select("id", { count: "exact", head: true }).eq("processo_id", processoId).eq("especial", false);
  if ((count ?? 0) > 0) {
    await avisar("erro", "Este processo já tem linha do tempo. Use Personalização de etapas para ajustar.");
    revalidatePath(`/processos/${processoId}`);
    return;
  }
  const { data: catalogo } = await supabase
    .from("etapas_padrao")
    .select("nome, ordem")
    .eq("categoria", processo.categoria)
    .eq("tipo", "sequencial")
    .order("ordem");
  const etapas = (catalogo ?? []).filter((ep) => !ETAPAS_OPCIONAIS.includes(ep.nome));
  if (!etapas.length) {
    await avisar("erro", "Não há etapas padrão cadastradas para esta categoria (Configurações › Etapas padrão).");
    return;
  }
  const ok = await checar(
    supabase.from("etapas").insert(
      etapas.map((ep) => ({ processo_id: processoId, nome: ep.nome, ordem: ep.ordem, status: "pendente", especial: false, responsavel_id: processo.responsavel_id ?? sessao.userId, data_prevista: prazoPadraoEtapa(ep.nome, processo.data_assinatura) })),
    ),
    "criar a linha do tempo",
  );
  if (ok) await avisar("sucesso", `Linha do tempo criada com ${etapas.length} etapas. Ajuste os prazos em cada etapa.`);
  after(() => reconciliarAgendaProcesso(supabase, processoId));
  revalidatePath(`/processos/${processoId}`);
  revalidatePath("/vendas");
  revalidatePath("/");
}
