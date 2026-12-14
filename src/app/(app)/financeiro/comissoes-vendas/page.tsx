import Link from "next/link";
import { redirect } from "next/navigation";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { AbasComissoes } from "@/components/financeiro/abas-comissoes";
import { INPUT_CLASS } from "@/components/ui/styles";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual, GESTORES } from "@/lib/usuario-atual";
import {
  GRUPOS, SITUACOES, emAberto, filtrar, grupoDe, lerFiltros, situacaoDe, totaisEmAberto, type ComissaoVenda,
} from "@/lib/financeiro/comissoes-vendas";

export const metadata = { title: "Comissões de vendas | Vitral" };

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string | null) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "Sem data");
const COR: Record<string, string> = {
  a_pagar: "border-amber-200 bg-amber-50 text-amber-900",
  parcial: "border-sky-200 bg-sky-50 text-sky-800",
  paga: "border-emerald-200 bg-emerald-50 text-emerald-800",
  cancelada: "border-border bg-background text-ink-muted",
};

type Linha = {
  id: string; processo_id: string; beneficiario_nome: string | null; tipo_beneficiario: string;
  valor_previsto: number | null; valor_recebido: number | null; data_prevista: string | null; status: string;
  parcela_numero: number | null; parcela_total: number | null;
  corretores: { nome: string | null } | null;
  processos: { id: string; numero_processo: string | null; status: string; imoveis: { endereco: string | null } | null } | null;
};

export default async function ComissoesVendasPage({ searchParams }: { searchParams: Promise<{ situacao?: string; grupo?: string; mes?: string }> }) {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo || !usuario.tenant_id || !GESTORES.includes(usuario.nivel_acesso)) redirect("/");
  const f = lerFiltros(await searchParams);
  const db = await createClient();
  const { data, error } = await db
    .from("comissoes")
    .select("id, processo_id, beneficiario_nome, tipo_beneficiario, valor_previsto, valor_recebido, data_prevista, status, parcela_numero, parcela_total, corretores!comissoes_beneficiario_id_fkey(nome), processos!inner(id, numero_processo, status, categoria, tenant_id, imoveis(endereco))")
    .eq("processos.tenant_id", usuario.tenant_id)
    .eq("processos.categoria", "venda")
    .neq("processos.status", "cancelado")
    .order("data_prevista", { ascending: true, nullsFirst: false })
    .limit(2000);
  if (error) return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">Não foi possível carregar as comissões. Tente novamente.</p>;

  const linhas = (data ?? []) as unknown as Linha[];
  const todas: ComissaoVenda[] = linhas.map((c) => ({
    id: c.id,
    processoId: c.processo_id,
    beneficiario: c.tipo_beneficiario === "sacra" ? "Sacra" : c.corretores?.nome || c.beneficiario_nome || "Beneficiário não informado",
    tipo: c.tipo_beneficiario,
    valorPrevisto: c.valor_previsto === null ? null : Number(c.valor_previsto),
    valorRecebido: c.valor_recebido === null ? null : Number(c.valor_recebido),
    dataPrevista: c.data_prevista,
    status: c.status,
    parcela: c.parcela_total && c.parcela_total > 1 ? `${c.parcela_numero ?? "?"}/${c.parcela_total}` : null,
  }));
  const proc = new Map(linhas.map((c) => [c.processo_id, c.processos]));
  const visiveis = filtrar(todas, f);
  const totais = totaisEmAberto(filtrar(todas, { ...f, situacao: "abertas", grupo: "todos" }));
  const porVenda = new Map<string, ComissaoVenda[]>();
  for (const c of visiveis) porVenda.set(c.processoId, [...(porVenda.get(c.processoId) ?? []), c]);
  const meses = [...new Set(todas.flatMap((c) => (c.dataPrevista ? [c.dataPrevista.slice(0, 7)] : [])))].sort();
  const nomeMes = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const link = (p: Record<string, string>) => {
    const q = new URLSearchParams({ situacao: f.situacao, grupo: f.grupo, ...(f.mes ? { mes: f.mes } : {}), ...p });
    for (const [k, v] of [...q]) if (!v || v === "todos") q.delete(k);
    return `/financeiro/comissoes-vendas?${q}`;
  };

  return (
    <div className="financeiro-ui w-full min-w-0 space-y-5">
      <CabecalhoPagina destaque titulo="Comissões de vendas" descricao="O que a Sacra tem a receber e o que falta pagar à equipe e aos parceiros, venda por venda. Os valores vêm das comissões cadastradas em cada processo." />
      <AbasComissoes atual="vendas" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="v08-card v08-verde rounded-xl border border-border bg-surface p-4 shadow-sm"><p className="text-xs text-ink-muted">Sacra a receber</p><p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">{brl(totais.sacra)}</p></div>
        <div className="v08-card v08-rosa rounded-xl border border-border bg-surface p-4 shadow-sm"><p className="text-xs text-ink-muted">A pagar à equipe</p><p className="mt-1 text-xl font-bold tabular-nums text-rose-700">{brl(totais.equipe)}</p></div>
        <div className="v08-card v08-ouro rounded-xl border border-border bg-surface p-4 shadow-sm"><p className="text-xs text-ink-muted">A pagar a parceiros e externos</p><p className="mt-1 text-xl font-bold tabular-nums text-rose-700">{brl(totais.parceiros)}</p></div>
      </div>
      {f.mes && <p className="text-xs text-ink-muted">Totais do mês de {nomeMes(f.mes)}.</p>}

      <div className="flex flex-wrap items-end gap-3">
        <nav aria-label="Situação" className="flex flex-wrap gap-2">
          {([["abertas", "Em aberto"], ["pagas", "Pagas"], ["canceladas", "Canceladas"], ["todas", "Todas"]] as const).map(([v, n]) => (
            <Link key={v} href={link({ situacao: v })} aria-current={f.situacao === v ? "page" : undefined}
              className={`min-h-11 rounded-lg border px-3 py-3 text-sm ${f.situacao === v ? "border-brand bg-brand text-white" : "border-border"}`}>{n}</Link>
          ))}
        </nav>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="situacao" value={f.situacao} />
          <label className="text-xs font-medium text-ink-muted">Quem
            <select name="grupo" defaultValue={f.grupo} className={`mt-1 block ${INPUT_CLASS}`}>
              <option value="todos">Todos</option>
              {(Object.keys(GRUPOS) as (keyof typeof GRUPOS)[]).map((g) => <option key={g} value={g}>{GRUPOS[g]}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-ink-muted">Mês previsto
            <select name="mes" defaultValue={f.mes} className={`mt-1 block ${INPUT_CLASS}`}>
              <option value="">Todos</option>
              {meses.map((m) => <option key={m} value={m}>{nomeMes(m)}</option>)}
            </select>
          </label>
          <button className="min-h-11 rounded-lg border border-border px-4 text-sm font-medium">Mostrar</button>
        </form>
      </div>

      {!porVenda.size ? (
        <p className="rounded-xl border border-border p-6 text-ink-muted">Nenhuma comissão neste filtro.</p>
      ) : (
        <div className="space-y-3">
          {[...porVenda.entries()].map(([processoId, itens]) => {
            const p = proc.get(processoId);
            return (
              <section key={processoId} className="v08-card v08-marca rounded-xl border border-border bg-surface">
                <Link href={`/processos/${processoId}`} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/70 px-4 py-3 hover:bg-background">
                  <span className="min-w-0 break-words font-semibold text-ink">{p?.imoveis?.endereco || p?.numero_processo || "Venda"}</span>
                  <span className="text-xs text-ink-muted">{p?.numero_processo}{p?.status === "concluido" ? " · concluída" : ""}</span>
                </Link>
                <ul className="divide-y divide-border/70">
                  {itens.map((c) => {
                    const s = situacaoDe(c.status);
                    const falta = emAberto(c);
                    return (
                      <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                        <span className="min-w-0 flex-1">
                          <span className="block break-words text-ink">{c.beneficiario}{c.parcela ? ` · parcela ${c.parcela}` : ""}</span>
                          <span className="block text-xs text-ink-muted">{GRUPOS[grupoDe(c.tipo)]} · previsão {dataBR(c.dataPrevista)}</span>
                        </span>
                        <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${COR[s]}`}>{SITUACOES[s]}</span>
                        <span className="num w-32 text-right font-semibold tabular-nums">
                          {c.valorPrevisto === null ? "Sem valor" : brl(c.valorPrevisto)}
                          {falta > 0 && falta !== c.valorPrevisto && <span className="block text-xs font-normal text-ink-muted">falta {brl(falta)}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      <p className="text-xs text-ink-muted">Para mudar valor, data ou situação de uma comissão, abra a venda (clique no endereço) e edite na seção de comissões.</p>
    </div>
  );
}
