import type { CategoriaProcesso } from "@/lib/types";

export type PartePanorama = { rotulo: string; nome: string };

type NomesPartes = {
  comprador?: string | null;
  vendedor?: string | null;
  locador?: string | null;
  locatario?: string | null;
};

const nomeInformado = (nome?: string | null) => nome?.trim() || "Não informado";

/** Os papéis vêm dos campos do cadastro, nunca da posição em uma lista de nomes. */
export function partesPanorama(categoria: CategoriaProcesso, nomes: NomesPartes): PartePanorama[] {
  if (categoria === "locacao") return [
    { rotulo: "Locador", nome: nomeInformado(nomes.locador) },
    { rotulo: "Locatário", nome: nomeInformado(nomes.locatario) },
  ];
  if (categoria === "venda") return [
    { rotulo: "Vendedor", nome: nomeInformado(nomes.vendedor) },
    { rotulo: "Comprador", nome: nomeInformado(nomes.comprador) },
  ];
  if (categoria === "financiamento") return [
    { rotulo: "Comprador", nome: nomeInformado(nomes.comprador) },
    ...(nomes.vendedor?.trim() ? [{ rotulo: "Vendedor", nome: nomeInformado(nomes.vendedor) }] : []),
  ];
  return [];
}

export function textoPartesPanorama(partes: PartePanorama[]): string {
  return partes.map(p => `${p.rotulo}: ${p.nome}`).join(" · ");
}
