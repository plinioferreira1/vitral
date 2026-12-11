import Link from "next/link";

/** Atalho entre as duas telas de Comissões do Financeiro. */
export function AbasComissoes({ atual }: { atual: "vendas" | "financiamento" }) {
  const abas = [
    { chave: "vendas", nome: "Vendas", href: "/financeiro/comissoes-vendas" },
    { chave: "financiamento", nome: "Financiamento", href: "/financeiro/comissoes-financiamento" },
  ] as const;
  return (
    <nav aria-label="Comissões" className="flex gap-2">
      {abas.map((a) => (
        <Link key={a.chave} href={a.href} aria-current={atual === a.chave ? "page" : undefined}
          className={`min-h-11 rounded-lg border px-4 py-3 text-sm ${atual === a.chave ? "border-brand bg-brand text-white" : "border-border text-ink"}`}>
          {a.nome}
        </Link>
      ))}
    </nav>
  );
}
