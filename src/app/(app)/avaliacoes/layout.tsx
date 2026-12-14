import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AVALIACOES_ATIVAS } from "@/lib/avaliacao/permissoes";

/** Módulo desativado operacionalmente: os registros e arquivos são preservados. */
export default function ModuloAvaliacaoLayout({ children }: { children: ReactNode }) {
  if (!AVALIACOES_ATIVAS) redirect("/");
  return children;
}
