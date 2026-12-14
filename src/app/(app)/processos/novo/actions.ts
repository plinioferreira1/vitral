"use server";

import { modalidadeFinanciamento } from "@/lib/processos/modalidade";
import { resolverCorretorEscolhido, validarCorretores } from "@/lib/corretores-servidor";
import { exigirUsuario } from "@/lib/usuario-atual";

import { checar } from "@/lib/aviso";

import { after } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hojeISO } from "@/lib/data-br";
import { reconciliarAgendaProcesso } from "@/lib/google-agenda";
import { valorDaLista } from "@/lib/validacao";

/**
 * Acha um registro pelo nome (exato, sem diferenciar maiúsculas)
 * numa tabela do tenant; se não existir, cria na hora com esse
 * nome. É o que permite digitar um nome novo direto no formulário
 * em vez de precisar cadastrar antes em outro lugar.
 */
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

export async function criarProcesso(formData: FormData) {
  const supabase = await createClient();

  const sessao = await exigirUsuario();
  if (!sessao) return;
  const { user } = sessao;

  const modeloProcessoId = String(formData.get("modelo_processo_id") ?? "");
  const categoria = valorDaLista("categoria_processo", formData.get("categoria"), "venda");
  const compradorNome = String(formData.get("comprador_nome") ?? "");
  const vendedorNome = String(formData.get("vendedor_nome") ?? "");
  const imovelEndereco = String(formData.get("imovel_endereco") ?? "");
  const bancoNome = String(formData.get("banco_nome") ?? "");
  const responsavelNome = String(formData.get("responsavel_nome") ?? "");
  const dataBase = String(formData.get("data_base") ?? "");
  const valorTotal = String(formData.get("valor_total") ?? "");
  const valorFinanciado = String(formData.get("valor_financiado") ?? "");
  const origem = String(formData.get("origem") ?? "").trim() || null;
  const etapasSelecionadas = formData.getAll("etapas_selecionadas") as string[];

  if (!modeloProcessoId || !dataBase) {
    redirect(`/processos/novo?erro=${encodeURIComponent("Modelo e data base são obrigatórios.")}`);
  }

  const usuarioRow = sessao.usuario;

  const tenantId = usuarioRow?.tenant_id;
  if (!tenantId) redirect("/onboarding");

  const { data: modeloProcesso } = await supabase
    .from("modelos_processo")
    .select("nome")
    .eq("id", modeloProcessoId)
    .single();

  const corretorSelecionado = String(formData.get("corretor_id") ?? "").trim() || null;
  const captadorId = categoria === "venda" ? String(formData.get("captador_id") ?? "").trim() || null : null;
  if (categoria !== "financiamento") {
    const erro = !formData.has("corretor_id") ? "Atualize a página e selecione o corretor novamente." : await validarCorretores(supabase, tenantId, [{ id: corretorSelecionado }, { id: captadorId }]);
    if (erro) redirect('/processos/novo?erro=' + encodeURIComponent(erro));
  }
  // Financiamento: "Indicação" vem da lista (indicacao_id) ou, de forma
  // explícita, de "Cadastrar novo" (indicacao_novo). Resolvida antes de criar
  // qualquer outro registro, para um nome recusado não deixar sobras.
  let indicacaoEscolhida: string | null = null;
  if (categoria === "financiamento") {
    const r = await resolverCorretorEscolhido(supabase, tenantId, {
      id: String(formData.get("indicacao_id") ?? "").trim() || null,
      novo: String(formData.get("indicacao_novo") ?? "").trim() || null,
    });
    if ("erro" in r) redirect('/processos/novo?erro=' + encodeURIComponent(r.erro));
    indicacaoEscolhida = r.id;
  }

  // Resolve (ou cria na hora) cada entidade digitada
  const compradorId = await resolverOuCriar(supabase, "clientes", "nome", tenantId, compradorNome);
  const vendedorId = await resolverOuCriar(supabase, "clientes", "nome", tenantId, vendedorNome);
  const imovelId = await resolverOuCriar(supabase, "imoveis", "endereco", tenantId, imovelEndereco);
  const bancoId = await resolverOuCriar(supabase, "bancos", "nome", tenantId, bancoNome);
  const corretorId = categoria === "financiamento" ? indicacaoEscolhida : corretorSelecionado;
  // o campo "Indicação" na tela virou o mesmo campo que antes era
  // "Corretor" — usa a mesma pessoa resolvida pros dois papéis.
  const indicacaoId = corretorId;

  // Responsável precisa ser alguém que já tem conta no sistema —
  // não dá pra "criar" uma pessoa nova aqui. Se não encontrar pelo
  // nome digitado, cai pra quem está criando o processo.
  let responsavelId = user.id;
  const responsavelEscolhido = String(formData.get("responsavel_id") ?? "").trim();
  if (responsavelEscolhido) {
    const { data: usuarioEscolhido } = await supabase
      .from("usuarios")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("ativo", true)
      .eq("id", responsavelEscolhido)
      .maybeSingle();
    if (usuarioEscolhido) responsavelId = usuarioEscolhido.id;
  } else if (responsavelNome.trim()) {
    const { data: usuarioEncontrado } = await supabase
      .from("usuarios")
      .select("id")
      .eq("tenant_id", tenantId)
      .ilike("nome", responsavelNome.trim())
      .limit(1)
      .maybeSingle();
    if (usuarioEncontrado) responsavelId = usuarioEncontrado.id;
  }

  // Número de processo legível: PROC-<ano>-<sequencial simples baseado em timestamp>
  const numeroProcesso = `PROC-${hojeISO().slice(0, 4)}-${Date.now().toString().slice(-5)}`;

  const { data: processo, error: errProcesso } = await supabase
    .from("processos")
    .insert({
      tenant_id: tenantId,
      modelo_processo_id: modeloProcessoId,
      numero_processo: numeroProcesso,
      numero_proposta_contrato: categoria === "financiamento" ? String(formData.get("numero_proposta_contrato") ?? "").trim() || null : null,
      codigo_san: categoria === "venda" ? String(formData.get("codigo_san") ?? "").trim() || null : null,
      comprador_id: compradorId,
      vendedor_id: vendedorId,
      imovel_id: imovelId,
      banco_id: bancoId,
      corretor_id: corretorId,
      captador_id: captadorId,
      participacao_vgv_revisada: categoria === "venda",
      situacao_comercial: null,
      responsavel_id: responsavelId,
      tipo: modeloProcesso?.nome ?? null,
      status: "ativo",
      categoria: categoria,
      valor_total: valorTotal ? Number(valorTotal) : null,
      valor_financiado: valorFinanciado ? Number(valorFinanciado) : null,
      modalidade_financiamento: categoria === "financiamento" ? modalidadeFinanciamento(formData.get("modalidade_financiamento")) : null,
      origem,
      ...(categoria === "venda" ? {
        fonte_lead: String(formData.get("fonte_lead") ?? "").trim().slice(0, 100) || null,
        fonte_lead_observacoes: String(formData.get("fonte_lead_observacoes") ?? "").trim().slice(0, 500) || null,
        mes_venda: /^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(String(formData.get("mes_venda") ?? "")) ? String(formData.get("mes_venda")) : null,
      } : {}),
      indicacao_id: indicacaoId,
      data_criacao: dataBase,
    } as never)
    .select("id")
    .single();

  if (errProcesso || !processo) {
    redirect(`/processos/novo?erro=${encodeURIComponent(errProcesso?.message ?? "Erro ao criar processo.")}`);
    return;
  }

  if (categoria === "financiamento") {
    // Financiamento segue um fluxo padrão: as etapas sequenciais da
    // categoria entram automaticamente. Situações especiais (Reprovado,
    // Desistência) só entram se/quando acontecerem, na tela do processo.
    const { data: todasEtapas } = await supabase
      .from("etapas_padrao")
      .select("id, nome, ordem")
      .eq("categoria", "financiamento")
      .eq("tipo", "sequencial")
      .order("ordem", { ascending: true });

    if (todasEtapas && todasEtapas.length > 0) {
      await checar(supabase.from("etapas").insert(
        todasEtapas.map((ep) => ({
          processo_id: processo.id,
          nome: ep.nome,
          responsavel_id: responsavelId,
          status: "pendente",
          ordem: ep.ordem,
          especial: false,
        }))
      ), "salvar");
    }
  } else if (etapasSelecionadas.length > 0) {
    const { data: etapasPadrao } = await supabase
      .from("etapas_padrao")
      .select("id, nome, ordem, tipo")
      .in("id", etapasSelecionadas);

    if (etapasPadrao && etapasPadrao.length > 0) {
      await checar(supabase.from("etapas").insert(
        etapasPadrao.map((ep) => ({
          processo_id: processo.id,
          nome: ep.nome,
          responsavel_id: responsavelId,
          status: "pendente",
          ordem: ep.ordem,
          especial: ep.tipo === "especial",
        }))
      ), "salvar");
    }
  }

  await checar(supabase.from("historico").insert({
    processo_id: processo.id,
    usuario_id: user.id,
    acao: "criou o processo",
    detalhe: { modelo: modeloProcesso?.nome },
  }), "salvar");

  after(() => reconciliarAgendaProcesso(supabase, processo.id));

  revalidatePath("/painel-sacra");
  revalidatePath("/vendas");
  if (categoria === "venda") revalidatePath("/vendas/fontes-leads");
  redirect(`/processos/${processo.id}`);
}
