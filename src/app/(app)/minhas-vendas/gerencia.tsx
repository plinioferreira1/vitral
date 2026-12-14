import "server-only";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  FILTROS_GERENCIA, comissoesDaPessoa, filtrarGerencia, lerFiltroGerencia, nomesExternos, resumoGerencia, sugerirExternos,
  type LinhaComissaoVenda,
} from "@/lib/comissoes-gerencia";
import { partesDaPessoa, resumoPartes, type RegistroComissaoFinanciamento } from "@/lib/comissoes-financiamento-participante";
import { STATUS_COMISSAO, STATUS_VENDA, dataVenda, valorComissao } from "@/lib/minhas-vendas";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type Processo = {
  id: string; numero_processo: string | null; status: string; categoria: string;
  imoveis: { endereco: string | null } | null; corretor: { nome: string | null } | null;
};

/**
 * Comissões da gerência: tudo o que é destinado à pessoa nas vendas (pelo
 * cadastro de corretor dela ou pela empresa pela qual recebe) e a parte dela
 * nos financiamentos. Lê com a sessão — o nível gerente já tem leitura dessas
 * tabelas (RLS); nada é gravado.
 */
export async function ComissoesGerencia({ usuarioId, usuarioNome, tenantId, pagamento, externosUrl }: {
  usuarioId: string; usuarioNome: string; tenantId: string; pagamento?: string; externosUrl: string[] | null;
}) {
  const db = await createClient();
  const [comissoes, corretores, financiamento] = await Promise.all([
    db.from("comissoes")
      .select("id, processo_id, beneficiario_id, beneficiario_nome, tipo_beneficiario, valor_previsto, valor_recebido, data_prevista, data_recebida, status, parcela_numero, parcela_total")
      .limit(5000),
    db.from("corretores").select("id").eq("tenant_id", tenantId).eq("usuario_id", usuarioId),
    db.from("financeiro_comissoes_financiamento")
      .select("processo_id, comissao_banco, mes_previsao, jefte_conduziu, jefte_captou, jefte_percentual, plinio_direto, indicador_id, plinio_percentual, indicacao_percentual, banco_recebido, banco_recebido_em, jefte_pago, jefte_pago_em, plinio_pago, plinio_pago_em, indicador_pago, indicador_pago_em")
      .eq("tenant_id", tenantId),
  ]);
  if (comissoes.error || corretores.error) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">Não foi possível carregar as comissões. Tente novamente.</p>;
  }

  const todas = (comissoes.data ?? []) as LinhaComissaoVenda[];
  const corretorIds = new Set((corretores.data ?? []).map((c) => c.id));
  const externos = nomesExternos(todas);
  // Sem escolha na tela, parte da sugestão (empresa com o nome da conta); a pessoa confirma ou muda.
  const escolhidos = externosUrl ?? sugerirExternos(usuarioNome, externos);
  const minhas = comissoesDaPessoa(todas, corretorIds, escolhidos);
  const filtro = lerFiltroGerencia(pagamento);
  const resumo = resumoGerencia(minhas);
  const visiveis = filtrarGerencia(minhas, filtro).sort((a, b) =>
    (a.status === "100% pago" ? 1 : 0) - (b.status === "100% pago" ? 1 : 0) || (a.data_prevista ?? "9999").localeCompare(b.data_prevista ?? "9999"));

  const ids = [...new Set(minhas.map((c) => c.processo_id))];
  const { data: processos } = ids.length
    ? await db.from("processos")
        .select("id, numero_processo, status, categoria, imoveis ( endereco ), corretor:corretores!processos_corretor_id_fkey ( nome )")
        .eq("tenant_id", tenantId).in("id", ids)
    : { data: [] };
  const proc = new Map(((processos ?? []) as unknown as Processo[]).map((p) => [p.id, p]));

  const partesFin = financiamento.error ? null
    : partesDaPessoa((financiamento.data ?? []) as unknown as RegistroComissaoFinanciamento[], usuarioId, corretorIds);
  const resumoFin = partesFin ? resumoPartes(partesFin) : null;

  const base = (mudar: Record<string, string>) => {
    const q = new URLSearchParams({ aba: "gerencia", pagamento: filtro, ...mudar });
    if (externosUrl) for (const e of externosUrl) q.append("ext", e);
    return `/minhas-vendas?${q}`;
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="titulo-vendas-gerencia" className="space-y-4">
        <div>
          <h2 id="titulo-vendas-gerencia" className="text-lg font-semibold">Vendas</h2>
          <p className="text-sm text-ink-muted">Comissões destinadas a você em todas as vendas, inclusive as que não são suas como corretor. Valores e situação seguem o cadastro de cada processo; canceladas ficam fora dos totais.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["A receber", brl(resumo.aReceber), "text-amber-800"],
            ["Já recebido", brl(resumo.recebido), "text-emerald-700"],
            ["Total previsto", brl(resumo.previsto), "text-ink"],
            ["Vendas com comissão", String(resumo.vendas), "text-ink"],
          ].map(([nome, valor, cor]) => (
            <div key={nome} className="v08-card v08-ouro rounded-xl border border-border bg-surface p-4 shadow-sm">
              <p className={`break-words text-xl font-bold tabular-nums ${cor}`}>{valor}</p>
              <p className="text-sm">{nome}</p>
            </div>
          ))}
        </div>
        {resumo.semValor > 0 && <p className="text-sm text-amber-900">{resumo.semValor} comissão(ões) sem valor cadastrado — não entram nos totais.</p>}

        <details className="rounded-xl border border-border bg-surface">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold text-brand">
            Beneficiários considerados seus ({corretorIds.size} cadastro(s) de corretor{escolhidos.length ? ` + ${escolhidos.length} empresa(s)` : ""})
          </summary>
          <form className="space-y-3 border-t border-border p-4 text-sm" action="/minhas-vendas">
            <input type="hidden" name="aba" value="gerencia" />
            <input type="hidden" name="pagamento" value={filtro} />
            <p className="text-ink-muted">Entram sempre as comissões dos cadastros de corretor ligados à sua conta. Marque também as empresas (beneficiários externos) pelas quais você recebe:</p>
            {externos.length ? (
              <ul className="space-y-1">
                {externos.map((nome) => (
                  <li key={nome}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <input type="checkbox" name="ext" value={nome} defaultChecked={escolhidos.includes(nome)} className="size-4 accent-brand" />
                      <span className="break-words">{nome}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : <p className="text-ink-muted">Nenhum beneficiário externo cadastrado nas vendas.</p>}
            <input type="hidden" name="ext" value="" />
            <button className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white">Aplicar</button>
          </form>
        </details>

        <nav aria-label="Filtrar comissões da gerência" className="flex flex-wrap gap-2">
          {FILTROS_GERENCIA.map(([valor, nome]) => (
            <Link key={valor} href={base({ pagamento: valor })} aria-current={filtro === valor ? "page" : undefined}
              className={`min-h-11 rounded-lg border px-3 py-3 text-sm ${filtro === valor ? "bg-brand text-white" : "border-border"}`}>{nome}</Link>
          ))}
        </nav>

        {visiveis.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {visiveis.map((c) => {
              const p = proc.get(c.processo_id);
              const recebido = Number(c.valor_recebido ?? 0);
              return (
                <li key={c.id} className="v08-card v08-marca min-w-0 space-y-2 rounded-xl border border-border bg-surface p-4 shadow-sm">
                  <Link href={`/processos/${c.processo_id}`} className="block min-h-11 text-brand hover:underline">
                    <p className="text-xs">{p?.numero_processo ?? "Processo"} · {p ? STATUS_VENDA[p.status] ?? p.status : ""}</p>
                    <p className="mt-0.5 break-words font-semibold">{p?.imoveis?.endereco || "Imóvel não informado"}</p>
                  </Link>
                  <p className="text-xs text-ink-muted">
                    Corretor da venda: {p?.corretor?.nome ?? "não informado"} · Recebe como: {c.tipo_beneficiario === "externo" ? c.beneficiario_nome : "corretor (seu cadastro)"}
                    {c.parcela_total && c.parcela_total > 1 ? ` · Parcela ${c.parcela_numero}/${c.parcela_total}` : ""}
                  </p>
                  <p className={`text-sm font-semibold ${c.status === "100% pago" ? "text-emerald-700" : c.status === "cancelada" ? "text-ink-muted" : "text-amber-800"}`}>{STATUS_COMISSAO[c.status] ?? c.status}</p>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div><dt className="text-xs text-ink-muted">Valor</dt><dd className="tabular-nums">{valorComissao(c.valor_previsto === null ? null : Number(c.valor_previsto))}</dd></div>
                    <div><dt className="text-xs text-ink-muted">Recebido</dt><dd className="tabular-nums">{recebido ? brl(recebido) : "—"}</dd></div>
                    <div><dt className="text-xs text-ink-muted">Previsão</dt><dd>{c.data_prevista ? dataVenda(c.data_prevista) : "Não informada"}</dd></div>
                    <div><dt className="text-xs text-ink-muted">Pago em</dt><dd>{c.data_recebida ? dataVenda(c.data_recebida) : "—"}</dd></div>
                  </dl>
                </li>
              );
            })}
          </ul>
        ) : <p className="rounded-xl border border-border p-6 text-ink-muted">Nenhuma comissão neste filtro.</p>}
      </section>

      <section aria-labelledby="titulo-fin-gerencia" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="titulo-fin-gerencia" className="text-lg font-semibold">Financiamentos</h2>
          <Link href="/meus-financiamentos?aba=comissoes" className="text-sm font-semibold text-brand hover:underline">Ver operação por operação →</Link>
        </div>
        {resumoFin ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["A receber", brl(resumoFin.aReceber), "text-amber-800"],
              ["Já recebido", brl(resumoFin.recebido), "text-emerald-700"],
              ["Operações com sua parte", String(new Set(partesFin!.map((p) => p.processoId)).size), "text-ink"],
              ["Aguardando apuração", String(resumoFin.aApurar), "text-ink"],
            ].map(([nome, valor, cor]) => (
              <div key={nome} className="v08-card v08-ouro rounded-xl border border-border bg-surface p-4 shadow-sm">
                <p className={`break-words text-xl font-bold tabular-nums ${cor}`}>{valor}</p>
                <p className="text-sm">{nome}</p>
              </div>
            ))}
          </div>
        ) : <p className="rounded-xl border border-border p-4 text-sm text-ink-muted">Não foi possível carregar as comissões de financiamento.</p>}
        <p className="text-xs text-ink-muted">Mesma conta de “Meus financiamentos”: a sua parte em cada operação, nunca o valor bruto do banco.</p>
      </section>
    </div>
  );
}
