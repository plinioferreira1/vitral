/**
 * "É meu?" — quem deve ver um processo ou uma etapa como sua responsabilidade
 * nos avisos (sino) e no panorama do Início. Só filtra o que é mostrado como
 * pendência pessoal; não muda acesso, permissões nem os dados.
 */
import type { DashboardIndicadoresDados } from "@/components/dashboard-indicadores";

/** A etapa é da pessoa quando ela é responsável pela etapa ou pelo processo. */
export function etapaDaPessoa(
  etapa: { responsavel_id: string | null },
  processo: { responsavel_id: string | null } | null,
  usuarioId: string,
): boolean {
  return etapa.responsavel_id === usuarioId || processo?.responsavel_id === usuarioId;
}

export type VisaoPanorama = "meus" | "todos";

/**
 * Indicadores do panorama só com os processos da pessoa (pelo responsável do
 * processo). Os números passam a contar só esses processos.
 */
export function indicadoresDaPessoa(
  indicadores: DashboardIndicadoresDados,
  usuarioId: string,
): DashboardIndicadoresDados {
  const resultado = {} as DashboardIndicadoresDados;
  for (const chave of Object.keys(indicadores) as (keyof DashboardIndicadoresDados)[]) {
    const ind = indicadores[chave];
    const itens = ind.itens.filter((i) => i.responsavelId === usuarioId);
    resultado[chave] = { ...ind, itens, valor: itens.length };
  }
  return resultado;
}
