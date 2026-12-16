import { doPedido } from "@/lib/debitos/retornos";
import { liberadoParaNivel } from "@/lib/em-finalizacao";
import { permissoesDebitos, type PermissoesDebitos } from "@/lib/debitos/permissoes";
import { resumirUnidade, type ParcelaFila } from "@/lib/debitos/fila";
import { competenciaComIptu } from "@/lib/debitos/regras";
import type { LinhaPainel, MetodoConsulta, StatusVerificacao, TipoVerificacao } from "@/lib/debitos/regras";
import { obterConfigDebitos, type ConfigDebitos } from "@/lib/debitos/rotina";
import type { Tables } from "@/lib/database.types";
import { getPermissoesUsuario } from "@/lib/permissoes";
import type { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const BUCKET_DEBITOS = "debitos-locacao";

export async function carregarPermissoes(supabase: Supabase, userId: string, nivel: string): Promise<PermissoesDebitos> {
  // tela em finalização: por enquanto só a gestão entra
  if (!liberadoParaNivel("debitos", nivel)) return { ver: false, operar: false, configurar: false };
  const { temLocacao } = await getPermissoesUsuario(supabase, userId, nivel);
  return permissoesDebitos(nivel, temLocacao);
}

export type Administradora = Tables<"condominio_administradoras">;
export type Verificacao = Tables<"debitos_verificacoes">;
export type Solicitacao = Tables<"debitos_solicitacoes"> & { itens: Tables<"debitos_solicitacao_itens">[] };
export type RespostaZoho = { replica: Pick<Tables<"debitos_replicas">,"autor_nome"|"corpo"|"enviada_em"> | null; id:string; tenant_id:string; mensagem_id:string; solicitacao_id:string|null; administradora_id:string|null; remetente:string; assunto:string; resumo:string|null; recebido_em:string; tem_anexo:boolean };

export type ContratoPainel = {
  id: string;
  numero: string;
  responsavel_id: string | null;
  responsavel: { nome: string } | null;
  ativo: boolean;
  imovel_id: string | null;
  possui_condominio: boolean | null;
  administradora_id: string | null;
  condominio_nome: string | null;
  condominio_unidade: string | null;
  condominio_bloco: string | null;
  condominio_email: string | null;
  condominio_codigo_unidade: string | null;
  condominio_observacoes: string | null;
  iptu_inscricao: string | null;
  imoveis: { endereco: string; cep: string | null; inscricao_iptu: string | null } | null;
  locatario: { nome: string } | null;
  locador: { nome: string } | null;
};

export type DadosPainel = {
  config: ConfigDebitos;
  administradoras: Administradora[];
  contratos: ContratoPainel[];
  verificacoes: Verificacao[];
  solicitacoes: Solicitacao[];
  respostasZoho: RespostaZoho[];
  linhas: (LinhaPainel & { contrato: ContratoPainel; inscricao: string | null; verificacaoCondominio: Verificacao | null; verificacaoIptu: Verificacao | null; contratosHistoricos: string[]; fila: ReturnType<typeof resumirUnidade> })[]; saldosDisponiveis: boolean;
};

const SELECT_CONTRATO = `id, numero, ativo, responsavel_id, imovel_id, possui_condominio, administradora_id, condominio_nome, condominio_unidade, condominio_bloco,
  condominio_email, condominio_codigo_unidade, condominio_observacoes, iptu_inscricao,
  imoveis ( endereco, cep, inscricao_iptu ),
  responsavel:usuarios!contratos_locacao_responsavel_id_fkey ( nome ),
  locatario:clientes!contratos_locacao_locatario_id_fkey ( nome ),
  locador:clientes!contratos_locacao_locador_id_fkey ( nome )`;

/** Tudo o que o painel de uma competência mostra. */
export async function carregarPainel(supabase: Supabase, tenantId: string, competencia: string): Promise<DadosPainel> {
  const [config, { data: administradoras }, { data: contratosRaw }, { data: verificacoes }, { data: solicitacoesRaw }, { data: respostasZoho }] = await Promise.all([
    obterConfigDebitos(supabase, tenantId),
    supabase.from("condominio_administradoras").select("*").order("nome"),
    supabase.from("contratos_locacao").select(SELECT_CONTRATO).eq("tenant_id", tenantId).order("numero"),
    supabase.from("debitos_verificacoes").select("*").eq("tenant_id", tenantId).eq("competencia", competencia),
    supabase.from("debitos_solicitacoes").select("*, itens:debitos_solicitacao_itens ( * )").eq("competencia", competencia).order("enviado_em", { ascending: false }),
    (supabase as unknown as SupabaseClient).from("debitos_respostas_email").select("id,tenant_id,mensagem_id,solicitacao_id,administradora_id,remetente,assunto,resumo,recebido_em,tem_anexo,replica:debitos_replicas(autor_nome,corpo,enviada_em),debitos_solicitacoes!inner(competencia)").eq("tenant_id",tenantId).eq("debitos_solicitacoes.competencia", competencia).order("recebido_em", { ascending: false }),
  ]);
  const todosContratos = (contratosRaw ?? []) as unknown as ContratoPainel[];
  const lista = verificacoes ?? [];
  const aplicavelIptu = competenciaComIptu(competencia, config.meses_iptu);
  const parcelas = new Map<string, ParcelaFila[]>();
  let saldosDisponiveis = true;
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from("debitos_itens")
      .select("valor,referencia,parcela,situacao, verificacao:debitos_verificacoes!inner(contrato_id,tipo,competencia)")
      .eq("tenant_id", tenantId).lte("verificacao.competencia", competencia)
      .order("id").range(offset, offset + 499);
    if (error) { saldosDisponiveis = false; parcelas.clear(); break; }
    for (const item of data ?? []) {
      const v = item.verificacao;
      if (!v) continue;
      const lista = parcelas.get(v.contrato_id) ?? [];
      lista.push({ tipo: v.tipo as TipoVerificacao, competencia: v.competencia, valor: item.valor, referencia: item.referencia, parcela: item.parcela, situacao: item.situacao });
      parcelas.set(v.contrato_id, lista);
    }
    if (!data || data.length < 500) break;
  }
  const anteriores = new Map<string, Parameters<typeof resumirUnidade>[1]>();
  for (let offset = 0; saldosDisponiveis; offset += 500) {
    const { data, error } = await supabase.from("debitos_verificacoes")
      .select("contrato_id,tipo,competencia,status,verificado_em")
      .eq("tenant_id", tenantId).eq("status", "com_debitos").lt("competencia", competencia)
      .order("id").range(offset, offset + 499);
    if (error) { saldosDisponiveis = false; break; }
    for (const v of data ?? []) {
      const lista = anteriores.get(v.contrato_id) ?? [];
      lista.push({ ...v, tipo: v.tipo as TipoVerificacao, status: "com_debitos" });
      anteriores.set(v.contrato_id, lista);
    }
    if (!data || data.length < 500) break;
  }
  const porContrato = new Map<string, { condominio?: Verificacao; iptu_tlp?: Verificacao }>();
  for (const v of lista) {
    const atual = porContrato.get(v.contrato_id) ?? {};
    atual[v.tipo as TipoVerificacao] = v;
    porContrato.set(v.contrato_id, atual);
  }
  const mapaAdm = new Map((administradoras ?? []).map((a) => [a.id, a]));

  const unidadeDe = (contrato: ContratoPainel) => contrato.imovel_id ?? contrato.id;
  const contratos = todosContratos.filter(c => c.ativo || porContrato.has(c.id) || anteriores.has(c.id) ||
    (parcelas.get(c.id) ?? []).some(p => !["recuperado", "pago_na_origem"].includes(p.situacao ?? "")));
  const porUnidade = new Map<string, ContratoPainel[]>();
  for (const contrato of contratos) {
    const chave = unidadeDe(contrato);
    porUnidade.set(chave, [...(porUnidade.get(chave) ?? []), contrato]);
  }
  const linhas = [...porUnidade.values()].map(grupo => {
    const c = grupo.find(item => item.ativo) ?? grupo.at(-1)!;
    const contratosHistoricos = todosContratos.filter(item => unidadeDe(item) === unidadeDe(c)).map(item => item.id);
    const v = porContrato.get(c.id);
    // a administradora registrada na verificação preserva o histórico se o vínculo mudar depois
    const admId = v?.condominio?.administradora_id ?? c.administradora_id;
    const adm = admId ? mapaAdm.get(admId) : undefined;
    return {
      contratoId: c.id,
      imovel: c.imoveis?.endereco ? [c.imoveis.endereco,c.imoveis.cep ? `CEP ${c.imoveis.cep}` : null].filter(Boolean).join(" · ") : c.numero,
      inquilino: c.locatario?.nome ?? null,
      condominioNome: c.condominio_nome,
      administradoraId: adm?.id ?? null,
      administradoraNome: adm?.nome ?? null,
      metodo: (adm?.metodo_consulta ?? null) as MetodoConsulta | null,
      condominio: v?.condominio ? { id: v.condominio.id, status: v.condominio.status as StatusVerificacao } : null,
      iptu: v?.iptu_tlp ? { id: v.iptu_tlp.id, status: v.iptu_tlp.status as StatusVerificacao } : null,
      contrato: c,
      inscricao: c.imoveis?.inscricao_iptu?.trim() || c.iptu_inscricao?.trim() || null,
      verificacaoCondominio: v?.condominio ?? null,
      verificacaoIptu: v?.iptu_tlp ?? null,
      contratosHistoricos,
      fila: resumirUnidade(
        contratosHistoricos.flatMap(id => parcelas.get(id) ?? []),
        [
          ...[v?.condominio, v?.iptu_tlp].flatMap(item => item ? [{ ...item, tipo: item.tipo as TipoVerificacao, status: item.status as StatusVerificacao }] : []),
          ...contratosHistoricos.flatMap(id => anteriores.get(id) ?? []),
        ],
        c.ativo && aplicavelIptu && !v?.iptu_tlp,
        c.ativo && c.possui_condominio !== false && !v?.condominio,
      ),
    };
  });
  linhas.sort((a, b) => a.imovel.localeCompare(b.imovel, "pt-BR", { numeric: true }));

  return {
    config,
    administradoras: administradoras ?? [],
    contratos,
    verificacoes: lista,
    solicitacoes: (solicitacoesRaw ?? []) as unknown as Solicitacao[],
    respostasZoho: ((respostasZoho ?? []) as unknown as RespostaZoho[]).filter(r => (solicitacoesRaw ?? []).some(s => doPedido(s,r) && s.destinatario.trim().toLowerCase() === r.remetente.trim().toLowerCase())),
    linhas,
    saldosDisponiveis,
  };
}

export type DetalheContrato = {
  itens: Tables<"debitos_itens">[];
  historico: (Verificacao & { itens: Tables<"debitos_itens">[] })[];
  eventos: Tables<"debitos_eventos">[];
};

/** Débitos lançados, histórico de competências e auditoria de um imóvel. */
export async function carregarDetalhe(supabase: Supabase, contratosIds: string[], verificacaoIds: string[]): Promise<DetalheContrato> {
  const [{ data: itens }, { data: historico }, { data: eventos }] = await Promise.all([
    verificacaoIds.length
      ? supabase.from("debitos_itens").select("*").in("verificacao_id", verificacaoIds).order("criado_em")
      : Promise.resolve({ data: [] as Tables<"debitos_itens">[] }),
    supabase
      .from("debitos_verificacoes")
      .select("*, itens:debitos_itens ( * )")
      .in("contrato_id", contratosIds)
      .order("competencia", { ascending: false })
      .limit(48),
    supabase.from("debitos_eventos").select("*").in("contrato_id", contratosIds).order("criado_em", { ascending: false }).limit(30),
  ]);
  return {
    itens: itens ?? [],
    historico: (historico ?? []) as unknown as DetalheContrato["historico"],
    eventos: eventos ?? [],
  };
}
