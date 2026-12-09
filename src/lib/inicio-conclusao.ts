/** Classifica prazos da conclusão da venda sem confundir registro posterior com inadimplência contratual. */
export type EtapaConclusao = { nome: string; status: string; data_prevista: string | null };

export function avaliarConclusaoVenda(dataFinal: string | null, etapas: EtapaConclusao[], hoje: string) {
  if (!dataFinal) return { urgente: false, motivo: "Prazo final não informado" };
  const essenciais = etapas.filter((etapa) =>
    /entrega de chaves|libera[cç][aã]o de recursos|pagamento final|pagamento financiamento|pagamento fgts|quita[cç][aã]o|pagamento de saldo|pagamento do saldo|aguardando posse/i.test(etapa.nome)
  );
  const pendentes = essenciais.filter((e) => e.status !== "concluida" && e.status !== "cancelada");
  if (!pendentes.length) return { urgente: false, motivo: "Conclusão contratual cumprida ou sem obrigação final pendente identificada" };
  // A entrega de chaves com prazo específico futuro prevalece sobre a data geral do contrato.
  const entrega = pendentes.find((e) => /entrega de chaves|aguardando posse/i.test(e.nome));
  if (entrega?.data_prevista && entrega.data_prevista > hoje) {
    return { urgente: false, motivo: "Entrega agendada para data futura" };
  }
  if (dataFinal > hoje) return { urgente: false, motivo: "Prazo contratual ainda vigente" };
  const obrigacao = pendentes.find((e) => e.data_prevista && e.data_prevista <= hoje) ?? pendentes[0];
  return {
    urgente: true,
    motivo: (obrigacao?.nome ?? "Conclusão da venda") + (dataFinal < hoje ? " · prazo contratual ultrapassado" : " · vence hoje"),
  };
}

/** A conferência mensal de condomínio só exige atenção da gestão a partir do dia 15. */
export function filtrarAvisosInicio<T extends { chave: string }>(avisos: T[], hoje: string): T[] {
  const dia = Number(hoje.slice(8, 10));
  return avisos.filter((aviso) => {
    if (aviso.chave === "cond" && dia < 15) return false;
    return true;
  });
}
