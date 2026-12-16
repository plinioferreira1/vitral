import { alertasCarteira, type Alertas } from "./locacao/alertas";
import { aniversario } from "./locacao/ciclos";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { saldoEmAberto } from "@/lib/financeiro/baixa";
import { lerTodasPaginas } from "@/lib/financeiro/resumo-lista";
import { partesPanorama, type PartePanorama } from "@/lib/partes-panorama";

export function somarDiasISO(data: string, dias: number) {
  const d = new Date(data + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

type BaixaReajuste = { contrato_id: string | null; referencia: string | null };
type Contrato = { prazo_indeterminado?: boolean; aluguel_valor?:number|null; id: string; numero: string; vigencia_inicio: string | null; vigencia_fim: string | null; documento_origem_url?: string | null; imoveis: { endereco: string } | null; locador?: { nome: string } | null; locatario?: { nome: string } | null };
export type RevisaoLocacao = { aluguel?:number|null; id: string; titulo: string; data: string; partes?: PartePanorama[] };
export type PendenciaVigencia = { id: string; titulo: string; partes: PartePanorama[]; inicio: string | null; fim: string | null; documento: string | null };
export type AcompanhamentoLocacao = { alertas?:Alertas; indeterminados?:{id:string;titulo:string}[]; editar?: boolean; realizados?: RevisaoLocacao[]; reajustes: RevisaoLocacao[]; proximosReajustes: RevisaoLocacao[]; renovacoes: RevisaoLocacao[]; vencidos: RevisaoLocacao[]; semDatas: PendenciaVigencia[]; total: number; semInicio: number; semFim: number; error: boolean };
export const LOCACAO_INDISPONIVEL: AcompanhamentoLocacao = { reajustes: [], proximosReajustes: [], renovacoes: [], vencidos: [], semDatas: [], total: 0, semInicio: 0, semFim: 0, error: true };

/** Aniversário anual indicativo: sem presumir índice, valor ou se foi aplicado. */
export function classificarContratos(contratos: Contrato[], hoje: string, baixas: BaixaReajuste[] = []): AcompanhamentoLocacao {
  const ano = Number(hoje.slice(0, 4));
  const concluidos = new Set(baixas.map(b => b.contrato_id + "/" + b.referencia));
  const realizados: RevisaoLocacao[] = [];
  const limite = somarDiasISO(hoje, 60);
  const reajustes: RevisaoLocacao[] = [], renovacoes: RevisaoLocacao[] = [], proximosReajustes: RevisaoLocacao[] = [], vencidos: RevisaoLocacao[] = [];
  const indeterminados:{id:string;titulo:string}[]=[];
  const semDatas: PendenciaVigencia[] = [];
  let semInicio = 0, semFim = 0;
  for (const c of contratos) {
    const titulo = c.imoveis?.endereco || c.numero;
    const partes = partesPanorama("locacao", { locador: c.locador?.nome, locatario: c.locatario?.nome });
    if (!c.vigencia_inicio || (!c.prazo_indeterminado && !c.vigencia_fim)) semDatas.push({ id:c.id, titulo, partes, inicio:c.vigencia_inicio, fim:c.vigencia_fim, documento:c.documento_origem_url?.startsWith("https://drive.google.com/") ? c.documento_origem_url : null });
    if (!c.vigencia_inicio) semInicio++;
    else {
      for (const y of [ano, ano + 1]) {
        const data = aniversario(c.vigencia_inicio, y);
        if (data <= c.vigencia_inicio || data > limite) continue;
        const esteMes = data.slice(0, 7) === hoje.slice(0, 7);
        if (!esteMes && data < hoje) continue;
        if (concluidos.has(c.id + "/" + data)) {
          realizados.push({ id: c.id, titulo, partes, data: aniversario(c.vigencia_inicio, y + 1) });
          continue;
        }
        (esteMes ? reajustes : proximosReajustes).push({ id: c.id, titulo, partes, data, aluguel:c.aluguel_valor });
      }
    }
    if (c.prazo_indeterminado) indeterminados.push({id:c.id,titulo});
    else if (!c.vigencia_fim) semFim++;
    else if (c.vigencia_fim < hoje) vencidos.push({id:c.id,titulo,partes,data:c.vigencia_fim});
    else if (c.vigencia_fim >= hoje && c.vigencia_fim <= limite) renovacoes.push({ id: c.id, titulo, partes, data: c.vigencia_fim });
  }
  const ordenar = (itens: RevisaoLocacao[]) => itens.sort((a,b) => a.data.localeCompare(b.data));
  return { indeterminados, realizados: ordenar(realizados), reajustes: ordenar(reajustes), proximosReajustes: ordenar(proximosReajustes), renovacoes: ordenar(renovacoes), vencidos: ordenar(vencidos), semDatas: semDatas.sort((a,b)=>a.titulo.localeCompare(b.titulo,"pt-BR")), total: contratos.length, semInicio, semFim, error: false };
}

export async function obterAcompanhamentoLocacao(supabase: SupabaseClient<Database>, tenantId: string, hoje: string) {
  const [{ data }, baixas, acesso, seguros, contas, verificacoes] = await Promise.all([
    lerTodasPaginas((inicio, fim) => supabase.from("contratos_locacao")
    .select("id, numero, prazo_indeterminado, aluguel_valor, vigencia_inicio, vigencia_fim, documento_origem_url, imoveis ( endereco ), locador:clientes!contratos_locacao_locador_id_fkey ( nome ), locatario:clientes!contratos_locacao_locatario_id_fkey ( nome )")
    .eq("tenant_id", tenantId).eq("ativo", true).order("id").range(inicio, fim)),
    lerTodasPaginas((inicio, fim) => supabase.from("locacao_operacoes")
      .select("contrato_id,referencia").eq("tenant_id", tenantId).eq("tipo", "reajuste")
      .eq("estado", "concluido").gte("referencia", hoje.slice(0, 7) + "-01")
      .lte("referencia", somarDiasISO(hoje, 60)).order("id").range(inicio, fim)),
    supabase.rpc("usuario_pode_editar"),
    lerTodasPaginas((i,f)=>supabase.from("locacao_operacoes").select("contrato_id,referencia,prazo")
      .eq("tenant_id",tenantId).eq("tipo","seguro").eq("estado","vigente").order("id").range(i,f)),
    lerTodasPaginas((i,f)=>supabase.from("contas_locacao").select("id,contrato_id,tipo,competencia,vencimento,contratos_locacao!inner(tenant_id,ativo)")
      .eq("contratos_locacao.tenant_id",tenantId).eq("contratos_locacao.ativo",true).eq("status","pendente").in("tipo",["condominio","iptu"]).order("id").range(i,f)),
    lerTodasPaginas((i,f)=>supabase.from("debitos_verificacoes").select("id,contrato_id,tipo,competencia,status")
      .eq("tenant_id",tenantId).lte("competencia",hoje).in("status",["com_debitos","pendente","aguardando_administradora"]).order("id").range(i,f)),
  ]);
  return { ...classificarContratos(data, hoje, baixas.data), alertas:alertasCarteira(data,seguros.data,contas.data,verificacoes.data,hoje,somarDiasISO(hoje,30)), editar: acesso.data === true };
}

export type CompromissoHome = { id: string; descricao: string; tipo: "despesa" | "receita"; vencimento: string; saldo: number };
export type FinanceiroHome = { hoje: CompromissoHome[]; vencidos: CompromissoHome[]; proximos: CompromissoHome[]; error: boolean };
export const FINANCEIRO_INDISPONIVEL: FinanceiroHome = { hoje: [], vencidos: [], proximos: [], error: true };

type LinhaFinanceira = { id: string; descricao: string; tipo: "despesa" | "receita"; vencimento: string; valor: number; financeiro_baixas: { valor: number }[] };
export function separarCompromissos(linhas: LinhaFinanceira[], hoje: string): FinanceiroHome {
  const limite = somarDiasISO(hoje, 7);
  const resultado: FinanceiroHome = { hoje: [], vencidos: [], proximos: [], error: false };
  for (const l of linhas) {
    const saldo = saldoEmAberto(l.valor, l.financeiro_baixas ?? []);
    if (saldo <= 0 || l.vencimento > limite) continue;
    const item = { id: l.id, descricao: l.descricao, tipo: l.tipo, vencimento: l.vencimento, saldo };
    resultado[l.vencimento < hoje ? "vencidos" : l.vencimento === hoje ? "hoje" : "proximos"].push(item);
  }
  return resultado;
}
export async function obterFinanceiroHome(supabase: SupabaseClient<Database>, tenantId: string, hoje: string) {
  const { data } = await lerTodasPaginas((inicio, fim) => supabase.from("financeiro_lancamentos")
    .select("id, descricao, tipo, vencimento, valor, financeiro_baixas ( valor )")
    .eq("tenant_id", tenantId).in("status", ["pendente", "pago_parcial"])
    .lte("vencimento", somarDiasISO(hoje, 7)).order("vencimento").order("id").range(inicio, fim));
  return separarCompromissos(data, hoje);
}

export function somarCompromissos(itens: CompromissoHome[]) {
  return itens.reduce((s, item) => s + Math.round(item.saldo * 100), 0) / 100;
}
