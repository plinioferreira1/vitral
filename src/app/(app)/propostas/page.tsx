import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { LinkAjuda } from "@/components/link-ajuda";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PRIMARY_BUTTON_CLASS } from "@/components/ui/styles";
import { createClient } from "@/lib/supabase/server";
import { ListaDocumentosAssinatura } from "@/components/lista-documentos-assinatura";
import { apagarCartasPropostaSelecionadas } from "./bulk-actions";

export default async function PropostasPage() {
  const supabase = await createClient();
  const { data: propostas, error } = await supabase
    .from("cartas_proposta")
    .select(
      "id, status, criado_em, valor_total, imoveis ( endereco ), clientes!cartas_proposta_proponente_id_fkey ( nome ), usuarios!cartas_proposta_criado_por_fkey ( nome )"
    )
    .order("criado_em", { ascending: false });

  const rows = (propostas ?? []) as unknown as {
    id: string;
    status: string;
    criado_em: string;
    valor_total: number | null;
    imoveis: { endereco: string } | null;
    clientes: { nome: string } | null;
    usuarios: { nome: string } | null;
  }[];

  function brl(v: number | null): string {
    if (v === null) return "—";
    return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  const indicadores = [
    { label: "Total de propostas", valor: rows.length, classe: "text-ink" },
    { label: "Aguardando assinatura", valor: rows.filter((d) => d.status === "pendente").length, classe: "text-amber-700" },
    { label: "Assinadas", valor: rows.filter((d) => d.status === "assinado").length, classe: "text-emerald-700" },
  ];

  return (
    <div className="w-full min-w-0 space-y-4">
      <CabecalhoPagina destaque
        titulo="Propostas de compra"
        descricao="Proposta de compra — envie um link ou assine na hora, durante a visita."
        acao={
          <>
            <LinkAjuda slug="gerenciar-link-de-assinatura" rotulo="Validade do link" />
            <Link href="/propostas/nova" className={PRIMARY_BUTTON_CLASS}>
              <Plus size={17} aria-hidden /> Nova proposta
            </Link>
          </>
        }
      />
      {error ? (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          Não foi possível carregar as propostas. Atualize a página para tentar novamente.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
            {indicadores.map((i) => (
              <div key={i.label} className="v08-card v08-doc-indicador min-w-0 rounded-xl border border-border bg-surface px-3 py-3 shadow-sm">
                <p className="text-xs font-medium text-ink-muted">{i.label}</p>
                <p className={`mt-1 text-xl font-bold tabular-nums ${i.classe}`}>{i.valor}</p>
              </div>
            ))}
          </div>
          <ListaDocumentosAssinatura
            acao={apagarCartasPropostaSelecionadas}
            pessoaRotulo="Proponente"
            rotuloLista="Propostas de compra"
            novoHref="/propostas/nova"
            vazio="Nenhuma proposta criada"
            documentos={rows.map((p) => ({
              id: p.id,
              titulo: p.imoveis?.endereco ?? "Imóvel não informado",
              pessoa: p.clientes?.nome ?? "Não informado",
              status: p.status,
              valor: brl(p.valor_total),
              detalheRotulo: "Criado por",
              detalhe: p.usuarios?.nome ?? "Não informado",
              href: `/propostas/${p.id}`,
              editarHref: p.status === "pendente" ? `/propostas/${p.id}/editar` : undefined,
            }))}
          />
        </>
      )}
    </div>
  );
}
