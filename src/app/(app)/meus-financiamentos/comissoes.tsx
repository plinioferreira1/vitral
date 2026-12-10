import "server-only";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  FILTROS_COMISSAO, PAPEL_COMISSAO, PARTICIPANTES_FIXOS, SITUACAO_PARTE, filtrarPartes, lerFiltroComissao,
  partesDaPessoa, partesDoRegistro, resumoPartes, type RegistroComissaoFinanciamento,
} from "@/lib/comissoes-financiamento-participante";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string | null) => d ? new Date(`${d.slice(0, 10)}T12:00:00-03:00`).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : null;
const mesBR = (d: string | null) => d ? new Date(`${d.slice(0, 10)}T12:00:00-03:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }) : null;
const COR: Record<string, string> = {
  pago: "text-emerald-700", a_receber: "text-sky-800", aguardando_banco: "text-amber-800", apurar: "text-ink-muted",
};

/**
 * As comissões de financiamento são só da gestão (RLS). Aqui o servidor lê com a chave
 * de administrador — a página já conferiu login, conta ativa e acesso a Financiamentos — e
 * devolve só a parte da pessoa escolhida (quem não é gestão só escolhe a si mesmo).
 */
export async function ComissoesParticipante({ tenantId, alvo, nomes, pagamento, sufixo }: {
  tenantId: string; alvo: string; nomes: Map<string, string>; pagamento?: string; sufixo: string;
}) {
  const admin = createAdminClient();
  const [{ data: registros, error }, { data: corretores }] = await Promise.all([
    admin.from("financeiro_comissoes_financiamento")
      .select("processo_id, comissao_banco, mes_previsao, jefte_conduziu, jefte_captou, jefte_percentual, plinio_direto, indicador_id, plinio_percentual, indicacao_percentual, banco_recebido, banco_recebido_em, jefte_pago, jefte_pago_em, plinio_pago, plinio_pago_em, indicador_pago, indicador_pago_em")
      .eq("tenant_id", tenantId),
    admin.from("corretores").select("id, nome, usuario_id").eq("tenant_id", tenantId),
  ]);
  if (error) return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">Não foi possível carregar as comissões. Tente novamente.</p>;

  const lista = (registros ?? []) as unknown as RegistroComissaoFinanciamento[];
  const todas = alvo === "todos";
  const partes = todas
    ? lista.flatMap(partesDoRegistro)
    : partesDaPessoa(lista, alvo, new Set((corretores ?? []).filter((c) => c.usuario_id === alvo).map((c) => c.id)));

  const ids = [...new Set(partes.map((p) => p.processoId))];
  const { data: processos } = ids.length
    ? await admin.from("processos").select("id, numero_processo, status, comprador:clientes!processos_comprador_id_fkey ( nome ), bancos ( nome )").eq("tenant_id", tenantId).in("id", ids)
    : { data: [] };
  const proc = new Map((processos ?? []).map((p) => [p.id, p as unknown as { id: string; numero_processo: string | null; status: string; comprador: { nome: string | null } | null; bancos: { nome: string | null } | null }]));
  const nomeCorretor = new Map((corretores ?? []).map((c) => [c.id, c.nome]));
  const nomeFixo = new Map<string, string>([[PARTICIPANTES_FIXOS.jefte, "Jefté"], [PARTICIPANTES_FIXOS.plinio, "Plínio"]]);
  const quem = (p: { usuarioId: string | null; corretorId: string | null }) =>
    p.usuarioId ? nomes.get(p.usuarioId)?.replace(" (eu)", "") ?? nomeFixo.get(p.usuarioId) ?? "—" : nomeCorretor.get(p.corretorId ?? "") ?? "Corretor indicador";

  const filtro = lerFiltroComissao(pagamento);
  const resumo = resumoPartes(partes);
  const visiveis = filtrarPartes(partes, filtro).sort((a, b) =>
    (a.situacao === "pago" ? 1 : 0) - (b.situacao === "pago" ? 1 : 0) || (a.previsao ?? "9999").localeCompare(b.previsao ?? "9999"));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border p-4"><p className="text-2xl font-bold tabular-nums">{brl(resumo.aReceber)}</p><p className="text-sm">A receber</p></div>
        <div className="rounded-xl border border-border p-4"><p className="text-2xl font-bold tabular-nums">{brl(resumo.recebido)}</p><p className="text-sm">Já recebido</p></div>
        <div className="rounded-xl border border-border p-4"><p className="text-2xl font-bold">{resumo.aApurar}</p><p className="text-sm">Aguardando apuração</p></div>
      </div>
      <p className="text-sm text-ink-muted">Valores da sua parte, calculados sobre a comissão do banco já descontados os 14% da nota fiscal. A equipe financeira registra o recebimento do banco e os repasses.</p>
      <nav aria-label="Filtrar comissões" className="flex flex-wrap gap-2">
        {FILTROS_COMISSAO.map(([valor, nome]) => (
          <Link key={valor} href={`/meus-financiamentos?aba=comissoes&pagamento=${valor}${sufixo}`} aria-current={filtro === valor ? "page" : undefined}
            className={`min-h-11 rounded-lg border px-3 py-3 text-sm ${filtro === valor ? "bg-brand text-white" : "border-border"}`}>{nome}</Link>
        ))}
      </nav>
      {!visiveis.length ? (
        <p className="rounded-xl border border-border p-6 text-ink-muted">Nenhuma comissão neste filtro. As comissões aparecem quando a gestão cadastra a operação em Comissões de Financiamento.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visiveis.map((p, i) => {
            const pr = proc.get(p.processoId);
            return (
              <li key={`${p.processoId}-${p.papel}-${i}`} className="min-w-0 rounded-xl border border-border bg-white p-5">
                <Link href={`/processos/${p.processoId}`} className="block min-h-11 text-brand">
                  <p className="text-xs">{pr?.numero_processo ?? "Processo"} · {pr?.bancos?.nome ?? "Banco não informado"}</p>
                  <h2 className="mt-1 break-words font-semibold">{pr?.comprador?.nome ?? "Cliente não informado"}</h2>
                </Link>
                <p className={`mt-2 text-sm font-semibold ${COR[p.situacao]}`}>{SITUACAO_PARTE[p.situacao]}</p>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  {todas && <div className="col-span-2"><dt className="text-xs text-ink-muted">Participante</dt><dd>{quem(p)}</dd></div>}
                  <div className="col-span-2"><dt className="text-xs text-ink-muted">Participação</dt><dd>{PAPEL_COMISSAO[p.papel]}</dd></div>
                  <div><dt className="text-xs text-ink-muted">Valor</dt><dd className="tabular-nums">{p.previsto === null ? "A apurar" : brl(p.previsto)}</dd></div>
                  <div><dt className="text-xs text-ink-muted">Recebido</dt><dd className="tabular-nums">{p.pago ? brl(p.pago) : "—"}{p.pagoEm ? ` em ${dataBR(p.pagoEm)}` : ""}</dd></div>
                  <div className="col-span-2"><dt className="text-xs text-ink-muted">Previsão</dt><dd>{mesBR(p.previsao) ?? "Não informada"}</dd></div>
                </dl>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
