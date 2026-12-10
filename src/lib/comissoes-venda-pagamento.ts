/** Regras puras de recebimento de comissões. */
export function dataPagamentoValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const [ano, mes, dia] = data.split("-").map(Number);
  const calendario = new Date(Date.UTC(ano, mes - 1, dia));
  return calendario.getUTCFullYear() === ano
    && calendario.getUTCMonth() + 1 === mes
    && calendario.getUTCDate() === dia;
}

export function saldoComissao(valorPrevisto: number, valorRecebido: number | null): number {
  const centavos = Math.round(valorPrevisto * 100) - Math.round((valorRecebido ?? 0) * 100);
  return Math.max(0, centavos) / 100;
}
