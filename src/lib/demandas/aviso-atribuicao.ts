/** Uma atribuição já concluída não deve chegar como tarefa nova. */
export function demandaAindaPrecisaAviso(status: string): boolean {
  return status !== "concluida";
}
