/** Usa sempre o aniversário original, inclusive após um fevereiro de 28 dias. */
export function aniversario(inicio: string, ano: number) {
  const mes = inicio.slice(5, 7);
  const ultimo = new Date(Date.UTC(ano, Number(mes), 0)).getUTCDate();
  const dia = Math.min(Number(inicio.slice(8, 10)), ultimo);
  return ano + "-" + mes + "-" + String(dia).padStart(2, "0");
}

export function referenciaValida(tipo: "reajuste" | "renovacao", data: string,
  inicio: string | null, fim: string | null, novoFim: string) {
  if (tipo === "renovacao") return fim === data && novoFim > data;
  return !!inicio && data > inicio && aniversario(inicio, Number(data.slice(0, 4))) === data;
}
