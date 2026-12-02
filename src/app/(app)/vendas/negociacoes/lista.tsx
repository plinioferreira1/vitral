import Link from "next/link";
import { formasUsadas, lerFluxo } from "@/lib/negociacoes/fluxo";
import { MessageCircle } from "lucide-react";
import { CARD_CLASS } from "@/components/ui/styles";
import { formatarMoedaBR } from "@/lib/moeda";
import {
  descreverAcompanhamento,
  linkWhatsApp,
  type Negociacao,
} from "@/lib/negociacoes/regras";
import { AdiarContato } from "./acompanhamento-rapido";
import { SituacaoNegociacao, TOM_ACOMPANHAMENTO } from "./situacao";

type PropsLista = {
  lista: Negociacao[];
  hoje: string;
  podeEditar: boolean;
  nomeResponsavel: Map<string, string>;
  nomeCorretor: Map<string, string>;
};

function Contato({ n, hoje }: { n: Negociacao; hoje: string }) {
  const d = descreverAcompanhamento(n, hoje);
  return (
    <div className="min-w-0">
      <p className={`text-sm ${TOM_ACOMPANHAMENTO[d.tom]}`}>{d.texto}</p>
      {n.situacao === "em_andamento" && (
        <p className="truncate text-xs text-ink-muted" title={n.proxima_acao || undefined}>
          {n.proxima_acao || "Próxima ação a definir"}
        </p>
      )}
    </div>
  );
}

function WhatsApp({ n }: { n: Negociacao }) {
  const link = linkWhatsApp(n.telefone);
  if (!link) return n.telefone ? <span className="text-xs text-ink-muted">{n.telefone}</span> : null;
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
      aria-label={`Conversar no WhatsApp com ${n.cliente_nome} (${n.telefone})`}
    >
      <MessageCircle size={13} aria-hidden /> {n.telefone}
    </a>
  );
}

/** Formas de pagamento previstas (ex.: "Entrada · Financiamento · FGTS"). */
function FormasPagamento({ n }: { n: Negociacao }) {
  const formas = formasUsadas(lerFluxo(n.fluxo_pagamento));
  if (!formas.length) return null;
  return <p className="mt-0.5 whitespace-normal text-xs font-normal text-ink-muted">{formas.join(" · ")}</p>;
}

/** Tabela no computador: uma linha por negociação, como numa planilha. */
export function TabelaNegociacoes({ lista, hoje, podeEditar, nomeResponsavel, nomeCorretor }: PropsLista) {
  return (
    <div className={`${CARD_CLASS} hidden overflow-x-auto md:block`}>
      <table className="w-full min-w-[56rem] text-left text-sm">
        <caption className="sr-only">Negociações de venda</caption>
        <thead className="border-b border-border/70 bg-background/60 text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Cliente e imóvel</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Valor</th>
            <th scope="col" className="px-4 py-3 font-semibold">Corretor · Responsável</th>
            <th scope="col" className="px-4 py-3 font-semibold">Próximo contato</th>
            <th scope="col" className="px-4 py-3 font-semibold"><span className="sr-only">Ações</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {lista.map((n) => (
            <tr key={n.id} className="align-top hover:bg-background/50">
              <td className="max-w-[22rem] px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/vendas/negociacoes/${n.id}`} className="font-semibold text-brand hover:underline">
                    {n.cliente_nome}
                  </Link>
                  {n.situacao !== "em_andamento" && <SituacaoNegociacao situacao={n.situacao} />}
                </div>
                <p className="mt-0.5 break-words text-ink">{n.imovel_endereco}</p>
                <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                  <WhatsApp n={n} />
                  {n.codigo_san && <span className="text-xs text-ink-muted">SAN {n.codigo_san}</span>}
                </div>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                {n.valor > 0 ? formatarMoedaBR(n.valor) : <span className="text-ink-muted">A definir</span>}
                <FormasPagamento n={n} />
              </td>
              <td className="px-4 py-3">
                <p className={n.corretor_id ? "text-ink" : "text-ink-muted"}>
                  {n.corretor_id ? (nomeCorretor.get(n.corretor_id) ?? "Cadastro anterior") : "Corretor a definir"}
                </p>
                <p className="text-xs text-ink-muted">
                  Resp.: {nomeResponsavel.get(n.responsavel_id) ?? "indisponível"}
                </p>
              </td>
              <td className="max-w-[16rem] px-4 py-3">
                <Contato n={n} hoje={hoje} />
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col items-end gap-2">
                  <Link href={`/vendas/negociacoes/${n.id}`} className="text-sm font-medium text-brand hover:underline">
                    Abrir
                  </Link>
                  {podeEditar && n.situacao === "em_andamento" && <AdiarContato n={n} compacto />}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Cartões no celular: as mesmas informações, empilhadas. */
export function CartoesNegociacoes({ lista, hoje, podeEditar, nomeResponsavel, nomeCorretor }: PropsLista) {
  return (
    <ul className="space-y-3 md:hidden">
      {lista.map((n) => (
        <li key={n.id} className={`${CARD_CLASS} space-y-2.5 p-4`}>
          <div className="flex items-start justify-between gap-2">
            <Link href={`/vendas/negociacoes/${n.id}`} className="min-w-0 font-semibold text-brand hover:underline">
              {n.cliente_nome}
            </Link>
            <SituacaoNegociacao situacao={n.situacao} />
          </div>
          <p className="break-words text-sm text-ink">{n.imovel_endereco}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium tabular-nums">
              {n.valor > 0 ? formatarMoedaBR(n.valor) : "Valor a definir"}
            </span>
            <WhatsApp n={n} />
          </div>
          <FormasPagamento n={n} />
          <p className="text-xs text-ink-muted">
            {n.corretor_id ? (nomeCorretor.get(n.corretor_id) ?? "Corretor de cadastro anterior") : "Corretor a definir"}
            {" · "}Resp.: {nomeResponsavel.get(n.responsavel_id) ?? "indisponível"}
          </p>
          <Contato n={n} hoje={hoje} />
          {n.motivo_perda && <p className="break-words text-sm text-rose-800">Motivo: {n.motivo_perda}</p>}
          {podeEditar && n.situacao === "em_andamento" && <AdiarContato n={n} />}
        </li>
      ))}
    </ul>
  );
}
