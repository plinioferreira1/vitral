import Link from "next/link";
import { salvarCodigoSanProcesso } from "@/app/(app)/processos/[id]/actions";
import { BotaoEnviar } from "@/components/botao-enviar";

export const STATUS_LABEL: Record<string, string> = {
  ativo: "Ativo",
  pendente: "Pendente",
  concluido: "Concluído",
  arquivado: "Arquivado",
  cancelado: "Cancelado",
};

export const STATUS_COR: Record<string, string> = {
  ativo: "bg-emerald-50 text-emerald-700 border-emerald-100",
  pendente: "bg-amber-50 text-amber-700 border-amber-100",
  concluido: "bg-stone-100 text-stone-600 border-stone-200",
  arquivado: "bg-stone-100 text-stone-500 border-stone-200",
  cancelado: "bg-rose-50 text-rose-700 border-rose-200",
};

export type ProcessoRow = {
  id: string;
  numero_processo: string;
  codigo_san: string | null;
  numero_proposta_contrato?: string | null;
  tipo: string | null;
  status: string;
  data_criacao: string;
  data_assinatura: string | null;
  data_final_contrato: string | null;
  valor_total: number | null;
  valor_financiado: number | null;
  origem: string | null;
  imoveis: { endereco: string } | null;
  comprador: { nome: string } | null;
  vendedor: { nome: string } | null;
  corretores: { nome: string } | null;
  bancos: { nome: string } | null;
  indicacao: { nome: string } | null;
  modelos_processo: { nome: string } | null;
};

function formatarDataCurta(iso: string | null): string {
  if (!iso) return "—";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR");
}

export function TabelaProcessos({
  rows,
  ehFinanciamento,
  atrasosPorProcesso,
}: {
  rows: ProcessoRow[];
  ehFinanciamento: boolean;
  atrasosPorProcesso?: Map<string, number>;
}) {
  if (rows.length === 0) {
    return <p className="p-8 text-center text-sm text-ink-muted">Nenhum processo aqui.</p>;
  }
  return (
    <div className="min-w-0">
      {/* Celular: dados essenciais sem exigir rolagem de tabela por mais de 800px. */}
      <div className="divide-y divide-border md:hidden">
        {rows.map(p=>{
          const atrasos=atrasosPorProcesso?.get(p.id)??0;
          return <article key={p.id} className="min-w-0 space-y-3 px-3 py-4 sm:px-4">
            <div className="flex min-w-0 items-start gap-3">
              <label className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-background"
                aria-label={"Selecionar processo "+p.numero_processo}>
                <input type="checkbox" name="ids" value={p.id} aria-label={"Selecionar processo "+p.numero_processo}
                  className="size-5 accent-brand"/>
              </label>
              <div className="min-w-0 flex-1">
                <Link href={`/processos/${p.id}`}
                  className="block break-words text-sm font-semibold leading-5 text-ink underline-offset-2 hover:text-brand hover:underline">
                  {p.imoveis?.endereco??p.numero_processo}
                </Link>
                <p className="mt-1 text-xs text-ink-muted">Processo {p.numero_processo}</p>
              </div>
              <span className={`shrink-0 rounded-full border px-2 py-1 text-[11px] font-semibold ${STATUS_COR[p.status]??"border-border bg-background text-ink-muted"}`}>
                {STATUS_LABEL[p.status]??p.status}
              </span>
            </div>
            <dl className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div className="col-span-2 min-w-0"><dt className="text-ink-muted">{ehFinanciamento?"Cliente":"Comprador"}</dt>
                <dd className="mt-0.5 break-words font-medium text-ink">{p.comprador?.nome??"—"}</dd></div>
              {ehFinanciamento
                ?<>
                  <div className="min-w-0"><dt className="text-ink-muted">Financiamento</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{p.valor_financiado?Number(p.valor_financiado).toLocaleString("pt-BR",{style:"currency",currency:"BRL"}):"—"}</dd></div>
                  <div className="min-w-0"><dt className="text-ink-muted">Banco</dt>
                    <dd className="mt-0.5 break-words font-medium text-ink">{p.bancos?.nome??"—"}</dd></div>
                  {p.indicacao?.nome&&<div className="col-span-2 min-w-0"><dt className="text-ink-muted">Indicação</dt>
                    <dd className="mt-0.5 break-words text-ink">{p.indicacao.nome}</dd></div>}
                </>
                :<div className="col-span-2 min-w-0"><dt className="text-ink-muted">Vendedor</dt>
                  <dd className="mt-0.5 break-words text-ink">{p.vendedor?.nome??"—"}</dd></div>}
              <div><dt className="text-ink-muted">Assinatura</dt><dd className="mt-0.5 text-ink">{formatarDataCurta(p.data_assinatura)}</dd></div>
              <div><dt className="text-ink-muted">Prazo final</dt><dd className="mt-0.5 text-ink">{formatarDataCurta(p.data_final_contrato)}</dd></div>
            </dl>
            {atrasos>0&&<span className="inline-flex rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700">
              {atrasos} atraso{atrasos===1?"":"s"}
            </span>}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2">
              <details key={`${p.id}-mobile-${p.codigo_san??""}`} className="min-w-0">
                <summary className="flex min-h-11 cursor-pointer list-none items-center text-xs font-medium text-brand">
                  {p.codigo_san?`SAN: ${p.codigo_san}`:"+ Código SAN"}
                </summary>
                <form action={salvarCodigoSanProcesso} className="flex flex-wrap gap-2 pb-2">
                  <input type="hidden" name="processo_id" value={p.id}/>
                  <input name="codigo_san" defaultValue={p.codigo_san??""} placeholder="Código SAN"
                    className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-base outline-none focus:border-brand"/>
                  <BotaoEnviar className="min-h-11 rounded-lg bg-brand px-3 text-sm font-medium text-white">Salvar</BotaoEnviar>
                </form>
              </details>
              <Link href={`/processos/${p.id}`} className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-xs font-semibold text-brand">
                Abrir processo
              </Link>
            </div>
          </article>;
        })}
      </div>
      <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[820px] text-sm">
        <thead>
          <tr className="border-b border-border bg-background text-left text-xs text-ink-muted">
            <th className="w-8 px-5 py-3"></th>
            <th className="min-w-[160px] px-5 py-3 font-medium">Imóvel</th>
            {ehFinanciamento ? (
              <>
                <th className="min-w-[140px] px-5 py-3 font-medium">Cliente</th>
                <th className="min-w-[120px] px-5 py-3 font-medium">Valor financiado</th>
                <th className="min-w-[100px] px-5 py-3 font-medium">Indicação</th>
              </>
            ) : (
              <>
                <th className="min-w-[140px] px-5 py-3 font-medium">Comprador</th>
                <th className="min-w-[140px] px-5 py-3 font-medium">Vendedor</th>
              </>
            )}
            {ehFinanciamento && (
              <>
                <th className="min-w-[110px] px-5 py-3 font-medium">Modelo</th>
                <th className="min-w-[90px] px-5 py-3 font-medium">Banco</th>
              </>
            )}
            <th className="min-w-[100px] px-5 py-3 font-medium">Assinatura</th>
            <th className="min-w-[100px] px-5 py-3 font-medium">Prazo final</th>
            <th className="min-w-[90px] px-5 py-3 font-medium">Status</th>
            {atrasosPorProcesso && <th className="min-w-[90px] px-5 py-3 font-medium">Atrasos</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((p) => (
            <tr key={p.id} className="transition hover:bg-background">
              <td className="px-5 py-3">
                <input type="checkbox" name="ids" value={p.id} className="accent-brand" />
              </td>
              <td className="px-5 py-3">
                <Link href={`/processos/${p.id}`} className="hover:underline">
                  <span className="block whitespace-nowrap font-medium text-ink">
                    {p.imoveis?.endereco ?? "—"}
                  </span>
                </Link>
                <details key={`${p.id}-${p.codigo_san ?? ""}`} className="relative">
                  <summary className="cursor-pointer list-none font-mono text-xs text-ink-muted hover:text-brand">
                    {p.codigo_san ? `SAN: ${p.codigo_san}` : "+ Código SAN"}
                  </summary>
                  <form
                    action={salvarCodigoSanProcesso}
                    className="absolute left-0 z-10 mt-1 flex w-52 gap-1.5 rounded-md border border-border bg-surface p-2 shadow-md"
                  >
                    <input type="hidden" name="processo_id" value={p.id} />
                    <input
                      name="codigo_san"
                      defaultValue={p.codigo_san ?? ""}
                      placeholder="Código SAN"
                      className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                    />
                    <BotaoEnviar
                      className="shrink-0 rounded-md bg-brand px-2 py-1.5 text-xs font-medium text-white hover:opacity-90"
                    >
                      Salvar
                    </BotaoEnviar>
                  </form>
                </details>
              </td>
              {ehFinanciamento ? (
                <>
                  <td className="px-5 py-3">
                    <Link
                      href={`/processos/${p.id}`}
                      className="font-medium text-ink hover:underline"
                    >
                      {p.comprador?.nome ?? "—"}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-ink-muted">
                    {p.valor_financiado
                      ? `R$ ${Number(p.valor_financiado).toLocaleString("pt-BR")}`
                      : "—"}
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{p.indicacao?.nome ?? "—"}</td>
                </>
              ) : (
                <>
                  <td className="px-5 py-3">
                    <Link
                      href={`/processos/${p.id}`}
                      className="font-medium text-ink hover:underline"
                    >
                      {p.comprador?.nome ?? "—"}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{p.vendedor?.nome ?? "—"}</td>
                </>
              )}
              {ehFinanciamento && (
                <>
                  <td className="whitespace-nowrap px-5 py-3 text-ink-muted">
                    {p.modelos_processo?.nome ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-ink-muted">{p.bancos?.nome ?? "—"}</td>
                </>
              )}
              <td className="whitespace-nowrap px-5 py-3 text-ink-muted">
                {formatarDataCurta(p.data_assinatura)}
              </td>
              <td className="whitespace-nowrap px-5 py-3 text-ink-muted">
                {formatarDataCurta(p.data_final_contrato)}
              </td>
              <td className="whitespace-nowrap px-5 py-3">
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_COR[p.status]}`}
                >
                  {STATUS_LABEL[p.status]}
                </span>
              </td>
              {atrasosPorProcesso && (
                <td className="whitespace-nowrap px-5 py-3">
                  {(atrasosPorProcesso.get(p.id) ?? 0) > 0 ? (
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                      {atrasosPorProcesso.get(p.id)} atraso
                      {(atrasosPorProcesso.get(p.id) ?? 0) > 1 ? "s" : ""}
                    </span>
                  ) : (
                    <span className="text-xs text-ink-muted">—</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
