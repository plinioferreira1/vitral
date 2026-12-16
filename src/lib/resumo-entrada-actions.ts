"use server";

import { getUsuarioAtual } from "@/lib/usuario-atual";
import { createClient } from "@/lib/supabase/server";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { getEventosCalendario, type EventoCalendario } from "@/lib/queries";
import { obterAcompanhamentoLocacao, LOCACAO_INDISPONIVEL, type RevisaoLocacao } from "@/lib/inicio-v08";
import { hojeISO } from "@/lib/data-br";
import { comPrazo } from "@/lib/com-prazo";

type ListaContratos = { total: number; itens: RevisaoLocacao[] };
export type ComplementoResumoEntrada = {
  agenda: { total: number; itens: EventoCalendario[] } | null;
  locacao: { reajustes: ListaContratos; renovacoes: ListaContratos; erro: boolean } | null;
};

/** Somente leitura, sob a sessão e RLS do usuário; consultado apenas ao abrir o resumo. */
export async function carregarComplementoResumoEntrada(): Promise<ComplementoResumoEntrada> {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo || !usuario.tenant_id) return { agenda: null, locacao: null };
  const hoje = hojeISO();
  const supabase = await createClient();
  const permissoes = await getPermissoesUsuario(supabase, user.id, usuario.nivel_acesso);
  const [calendario, contratos] = await Promise.all([
    comPrazo<EventoCalendario[] | null>(getEventosCalendario(true), 4000, null),
    permissoes.temLocacao
      ? comPrazo(obterAcompanhamentoLocacao(supabase, usuario.tenant_id, hoje), 4000, LOCACAO_INDISPONIVEL)
      : Promise.resolve(null),
  ]);
  const eventos = calendario.valor?.filter(e =>
    e.data === hoje && !e.concluida && !e.id.startsWith("prazo-contrato-")
  );
  const lista = (itens: RevisaoLocacao[]): ListaContratos => ({ total: itens.length, itens: itens.slice(0, 5) });
  return {
    agenda: eventos ? { total: eventos.length, itens: eventos.slice(0, 3) } : null,
    locacao: contratos ? {
      reajustes: lista([...contratos.valor.reajustes,...contratos.valor.proximosReajustes]),
      renovacoes: lista([...contratos.valor.vencidos,...contratos.valor.renovacoes]),
      erro: contratos.valor.error,
    } : null,
  };
}
