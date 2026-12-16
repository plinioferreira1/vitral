import Link from "next/link";
import type { Alertas } from "@/lib/locacao/alertas";

export function AlertasCarteira({ dados }: { dados?: Alertas }) {
  if (!dados) return null;
  const grupos = [
    {nome:"Seguro-incêndio", itens:dados.seguros, ajuda:"Apólices vencidas, a iniciar ou com vencimento em até 30 dias."},
    {nome:"Condomínio e IPTU em aberto", itens:dados.encargos, ajuda:"Contas pendentes de contratos ativos."},
    {nome:"Conferências de condomínio e IPTU", itens:dados.conferencias, ajuda:"Solicitações em análise e débitos identificados por competência."},
  ];
  return <div className="divide-y divide-border border-t border-border text-sm">
    {grupos.map(({nome,itens,ajuda})=><details key={nome} className="px-3">
      <summary className="min-h-11 cursor-pointer py-3 font-medium">{nome} <strong className="float-right text-brand">{itens.length}</strong></summary>
      <p className="mb-2 text-xs text-ink-muted">{ajuda}</p>
      <ul className="max-h-72 divide-y divide-border overflow-auto">{itens.map(item=>
        <li key={item.id}><Link className="flex min-h-11 flex-wrap items-center justify-between gap-1 py-2 hover:text-brand" href={item.href}>
          <span>{item.titulo}<small className="block text-xs text-ink-muted">{item.detalhe}</small></span>
          <span className="text-xs">{item.data?.slice(0,itens===dados.conferencias?7:10).split("-").reverse().join("/")}</span>
        </Link></li>)}</ul>
    </details>)}
    {dados.semSeguro>0&&<Link href="/locacao/operacao?aba=seguro" className="block min-h-11 px-3 py-3 text-xs font-medium text-amber-800 hover:underline">
      {dados.semSeguro} {dados.semSeguro===1?"contrato sem apólice vigente cadastrada":"contratos sem apólice vigente cadastrada"} · Conferir cobertura →
    </Link>}
  </div>;
}
