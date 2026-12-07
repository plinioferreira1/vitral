"use server";
import { montarMotivoPerda } from "@/lib/negociacoes/motivos";
import { exigirUsuario } from "@/lib/usuario-atual";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { avisar, checar } from "@/lib/aviso";
import {
  podeEditarNegociacoes,
  somarDias,
  validarCadastro,
} from "@/lib/negociacoes/regras";
import { hojeISO } from "@/lib/data-br";
import { valorDaLista } from "@/lib/validacao";
import { validarFluxo } from "@/lib/negociacoes/fluxo";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { reconciliarAgendaProcesso } from "@/lib/google-agenda";

const uuid = (s: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();
async function sessaoEdicao() {
  const sessao = await exigirUsuario();
  if (!sessao) return null;
  const supabase = await createClient();
  const p = await getPermissoesUsuario(supabase, sessao.userId, sessao.nivel);
  if (!podeEditarNegociacoes(sessao.nivel, p.temVenda)) {
    await avisar("erro", "Você não tem permissão para alterar negociações.");
    return null;
  }
  return { ...sessao, supabase };
}
function revalidar(id: string) {
  for (const path of [
    "/",
    "/vendas",
    "/vendas/negociacoes",
    `/vendas/negociacoes/${id}`,
    "/painel-sacra",
    "/minhas-vendas",
  ])
    revalidatePath(path);
}
export async function salvarNegociacao(f: FormData) {
  const s = await sessaoEdicao();
  if (!s) return;
  const id = texto(f, "id");
  if (!uuid(id)) {
    await avisar("erro", "Identificação inválida. Atualize a página.");
    return;
  }
  const dados = {
    cliente_nome: texto(f, "cliente_nome"),
    telefone: texto(f, "telefone"),
    vendedor_nome: texto(f, "vendedor_nome"),
    codigo_san: texto(f, "codigo_san").slice(0, 60),
    imovel_endereco: texto(f, "imovel_endereco"),
    corretor_id: texto(f, "corretor_id"),
    responsavel_id: texto(f, "responsavel_id"),
    valor: Number(texto(f, "valor")),
    data_abertura: texto(f, "data_abertura"),
    previsao_fechamento: texto(f, "previsao_fechamento"),
    proxima_acao: texto(f, "proxima_acao"),
    data_acompanhamento: texto(f, "data_acompanhamento"),
    observacoes: texto(f, "observacoes"),
  };
  const erro = validarCadastro(dados, hojeISO());
  if (
    erro ||
    !uuid(dados.responsavel_id) ||
    (dados.corretor_id && !uuid(dados.corretor_id))
  ) {
    await avisar("erro", erro ?? "Escolha um responsável e corretor válidos.");
    return;
  }
  // Fluxo de pagamento: só enviado quando o formulário tem o campo; sem ele a
  // função do banco mantém o fluxo já gravado.
  const fluxo = f.has("fluxo_pagamento") ? validarFluxo(texto(f, "fluxo_pagamento")) : null;
  if (fluxo && "erro" in fluxo) {
    await avisar("erro", fluxo.erro);
    return;
  }
  const resultado = await createAdminClient().rpc("vendas_negociacao_salvar", {
    p_id: id,
    p_tenant_id: s.tenantId,
    p_usuario_id: s.userId,
    p_dados: fluxo ? { ...dados, fluxo_pagamento: fluxo.fluxo } : dados,
    p_versao: texto(f, "versao") || undefined,
  });
  if (!(await checar(Promise.resolve(resultado), "salvar negociação"))) return;
  revalidar(id);
  await avisar("sucesso", "Negociação salva.");
  redirect(`/vendas/negociacoes/${id}`);
}
/**
 * Ação rápida: registra a próxima ação e/ou a data do próximo contato sem
 * abrir o formulário completo. Relê a negociação e grava pela mesma função
 * do banco (`vendas_negociacao_salvar`), com a versão lida na tela — se
 * alguém alterou antes, a gravação é recusada em vez de sobrescrever.
 */
export async function registrarAcompanhamento(f: FormData) {
  const s = await sessaoEdicao();
  if (!s) return;
  const id = texto(f, "id");
  const versao = texto(f, "versao");
  if (!uuid(id) || !versao) {
    await avisar("erro", "Identificação inválida. Atualize a página.");
    return;
  }
  const hoje = hojeISO();
  const dias = Number(texto(f, "dias"));
  const dataInformada = texto(f, "data_acompanhamento");
  const novaData = f.has("dias")
    ? Number.isInteger(dias) && dias >= 0 && dias <= 365
      ? somarDias(hoje, dias)
      : null
    : dataInformada;
  if (novaData === null || (novaData && !/^\d{4}-\d{2}-\d{2}$/.test(novaData))) {
    await avisar("erro", "Confira a data do próximo contato.");
    return;
  }
  const { data: n, error } = await s.supabase
    .from("vendas_negociacoes")
    .select("*")
    .eq("id", id)
    .eq("tenant_id", s.tenantId)
    .maybeSingle();
  if (error || !n) {
    await avisar("erro", "Não foi possível localizar a negociação.");
    return;
  }
  if (n.situacao !== "em_andamento") {
    await avisar("erro", "Esta negociação já foi encerrada.");
    return;
  }
  const dados = {
    cliente_nome: n.cliente_nome,
    telefone: n.telefone,
    vendedor_nome: n.vendedor_nome,
    codigo_san: n.codigo_san,
    imovel_endereco: n.imovel_endereco,
    corretor_id: n.corretor_id ?? "",
    responsavel_id: n.responsavel_id,
    valor: Number(n.valor),
    data_abertura: n.data_abertura,
    previsao_fechamento: n.previsao_fechamento ?? "",
    proxima_acao: f.has("proxima_acao")
      ? texto(f, "proxima_acao").slice(0, 500)
      : n.proxima_acao,
    data_acompanhamento: novaData,
    observacoes: n.observacoes,
  };
  const erro = validarCadastro(dados, hoje);
  if (erro) {
    await avisar("erro", erro);
    return;
  }
  const resultado = await createAdminClient().rpc("vendas_negociacao_salvar", {
    p_id: id,
    p_tenant_id: s.tenantId,
    p_usuario_id: s.userId,
    p_dados: dados,
    p_versao: versao,
  });
  if (!(await checar(Promise.resolve(resultado), "registrar o acompanhamento")))
    return;
  revalidar(id);
  await avisar(
    "sucesso",
    novaData
      ? `Próximo contato: ${novaData.split("-").reverse().join("/")}.`
      : "Acompanhamento atualizado.",
  );
}
export async function encerrarNegociacao(f: FormData) {
  const s = await sessaoEdicao();
  if (!s) return;
  const id = texto(f, "id");
  const situacao = valorDaLista("situacao_negociacao", f.get("situacao"));
  const modelo = texto(f, "modelo_id");
  if (
    !uuid(id) ||
    !situacao ||
    situacao === "em_andamento" ||
    (situacao === "convertida" && !uuid(modelo))
  ) {
    await avisar("erro", "Confira a situação e o modelo de venda.");
    return;
  }
  let motivo = "";
  if (situacao === "perdida") {
    const m = montarMotivoPerda(texto(f, "motivo"), texto(f, "motivo_detalhe"));
    if (!m.ok) {
      await avisar("erro", m.erro);
      return;
    }
    motivo = m.texto;
  }
  const resultado = await createAdminClient().rpc(
    "vendas_negociacao_encerrar",
    {
      p_id: id,
      p_tenant_id: s.tenantId,
      p_usuario_id: s.userId,
      p_situacao: situacao,
      p_modelo_id: modelo || undefined,
      p_motivo: motivo || undefined,
      p_versao: texto(f, "versao") || undefined,
    },
  );
  if (!(await checar(Promise.resolve(resultado), "encerrar negociação")))
    return;
  revalidar(id);
  await avisar(
    "sucesso",
    situacao === "convertida"
      ? "Venda convertida em processo ativo."
      : "Perda registrada.",
  );
  if (resultado.data) {
    const processoId = resultado.data;
    after(() => reconciliarAgendaProcesso(s.supabase, processoId));
    redirect(`/processos/${processoId}`);
  }
  redirect(`/vendas/negociacoes/${id}`);
}
