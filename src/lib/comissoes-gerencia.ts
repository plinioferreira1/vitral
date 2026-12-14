/**
 * "Comissões da gerência" (aba de Minhas vendas, só para o nível gerente):
 * as comissões de vendas destinadas à pessoa em QUALQUER venda — pelo cadastro
 * de corretor ligado à conta (`corretores.usuario_id`) ou por um beneficiário
 * externo escolhido por ela (ex.: a empresa pela qual recebe). Só leitura:
 * não muda valores, status, VGV nem acesso. Funções puras.
 */
import { saldoComissao } from "./comissoes-venda-pagamento";

export type LinhaComissaoVenda = {
  id: string;
  processo_id: string;
  beneficiario_id: string | null;
  beneficiario_nome: string | null;
  tipo_beneficiario: string | null;
  valor_previsto: number | string | null;
  valor_recebido: number | string | null;
  data_prevista: string | null;
  data_recebida: string | null;
  status: string;
  parcela_numero: number | null;
  parcela_total: number | null;
};

const comparavel = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("pt-BR").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

/** Nomes de beneficiários externos distintos (para a pessoa escolher os seus). */
export function nomesExternos(linhas: LinhaComissaoVenda[]): string[] {
  const vistos = new Map<string, string>();
  for (const l of linhas) {
    const nome = l.beneficiario_nome?.trim();
    if (l.tipo_beneficiario !== "externo" || !nome) continue;
    const chave = comparavel(nome);
    if (!vistos.has(chave)) vistos.set(chave, nome);
  }
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/**
 * Sugestão inicial (a pessoa confirma ou muda na tela): beneficiários externos
 * que contêm o primeiro e o último nome da conta. Nunca usada para dar acesso.
 */
export function sugerirExternos(nomeUsuario: string, externos: string[]): string[] {
  const partes = comparavel(nomeUsuario).split(" ").filter((p) => p.length >= 3);
  if (partes.length < 2) return [];
  const chave = [partes[0], partes[partes.length - 1]];
  return externos.filter((nome) => {
    const palavras = new Set(comparavel(nome).split(" "));
    return chave.every((p) => palavras.has(p));
  });
}

/** Comissões da pessoa: pelos cadastros de corretor dela ou pelos externos escolhidos. */
export function comissoesDaPessoa(
  linhas: LinhaComissaoVenda[],
  corretorIds: ReadonlySet<string>,
  externosEscolhidos: readonly string[],
): LinhaComissaoVenda[] {
  const externos = new Set(externosEscolhidos.map(comparavel));
  return linhas.filter(
    (l) =>
      (l.beneficiario_id !== null && corretorIds.has(l.beneficiario_id)) ||
      (l.tipo_beneficiario === "externo" && !!l.beneficiario_nome && externos.has(comparavel(l.beneficiario_nome))),
  );
}

export type FiltroComissaoGerencia = "todas" | "a_receber" | "pagas" | "canceladas";
export const FILTROS_GERENCIA: [FiltroComissaoGerencia, string][] = [
  ["todas", "Todas"], ["a_receber", "A receber"], ["pagas", "Pagas"], ["canceladas", "Canceladas"],
];
export function lerFiltroGerencia(v: unknown): FiltroComissaoGerencia {
  return FILTROS_GERENCIA.some(([f]) => f === v) ? (v as FiltroComissaoGerencia) : "todas";
}
export function filtrarGerencia(linhas: LinhaComissaoVenda[], filtro: FiltroComissaoGerencia) {
  return linhas.filter((l) =>
    filtro === "todas" ? true :
    filtro === "pagas" ? l.status === "100% pago" :
    filtro === "canceladas" ? l.status === "cancelada" :
    l.status === "0% pago" || l.status === "50% pago");
}

const num = (v: number | string | null) => (v === null || v === "" ? 0 : Number(v) || 0);

/** Totais em reais (somados em centavos). Canceladas ficam fora dos valores. */
export function resumoGerencia(linhas: LinhaComissaoVenda[]) {
  const validas = linhas.filter((l) => l.status !== "cancelada");
  const c = (v: number) => Math.round(v * 100);
  const previsto = validas.reduce((s, l) => s + c(num(l.valor_previsto)), 0);
  const recebido = validas.reduce((s, l) => s + c(num(l.valor_recebido)), 0);
  const aReceber = validas
    .filter((l) => l.status !== "100% pago")
    .reduce((s, l) => s + c(saldoComissao(num(l.valor_previsto), num(l.valor_recebido))), 0);
  return {
    previsto: previsto / 100,
    recebido: recebido / 100,
    aReceber: aReceber / 100,
    vendas: new Set(validas.map((l) => l.processo_id)).size,
    semValor: validas.filter((l) => l.valor_previsto === null || l.valor_previsto === "").length,
  };
}
