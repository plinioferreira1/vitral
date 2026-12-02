import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** Volta para a página única de Configurações (usado no topo de cada configuração). */
export function ContextoConfiguracao() {
  return (
    <Link href="/configuracoes" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand hover:underline">
      <ChevronLeft size={16} aria-hidden /> Configurações
    </Link>
  );
}
