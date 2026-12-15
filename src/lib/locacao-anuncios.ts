import { somarDiasISO } from "@/lib/inicio-v08";

export const STATUS_ANUNCIO = ["ativo", "pausado", "locado"] as const;
export function dataISOValida(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return Number.isFinite(d.valueOf()) && d.toISOString().slice(0, 10) === s;
}
export function inicioSemana(data: string) {
  const d = new Date(data + "T00:00:00Z");
  return somarDiasISO(data, -((d.getUTCDay() + 6) % 7));
}
export function lerContagem(valor: FormDataEntryValue | null, opcional = false): number | null | undefined {
  const s = typeof valor === "string" ? valor.trim() : "";
  if (!s && opcional) return null;
  if (!/^\d+$/.test(s)) return undefined;
  const numero = Number(s);
  return Number.isSafeInteger(numero) && numero <= 10000000 ? numero : undefined;
}
export function lerValorCentavos(valor: FormDataEntryValue | null): number | null | undefined {
  const s = typeof valor === "string" ? valor.trim().replace(",", ".") : "";
  if (!s) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) return undefined;
  const numero = Math.round(Number(s) * 100);
  return Number.isSafeInteger(numero) && numero <= 100000000000 ? numero : undefined;
}
type DadosAnuncio = { imovel: string; proprietario: string };
type DadosSemana = { semana_inicio:string; visualizacoes:number|null; contatos:number; visitas_agendadas:number; visitas_realizadas:number; propostas:number; percepcoes:string; proximos_passos:string };
const dataBR = (data:string)=>data.split("-").reverse().join("/");
export function rascunhoFeedback(anuncio: DadosAnuncio, semana: DadosSemana) {
  const linhas = [
    anuncio.proprietario.trim().toLowerCase()==="a confirmar"?"Olá! Tudo bem?":"Olá, " + anuncio.proprietario + "! Tudo bem?",
    "",
    "Segue o acompanhamento semanal da divulgação de seu imóvel — " + anuncio.imovel + ".",
    "Período: " + dataBR(semana.semana_inicio) + " a " + dataBR(somarDiasISO(semana.semana_inicio,6)) + ".",
    "",
    ...(semana.visualizacoes !== null ? ["• Visualizações informadas: " + semana.visualizacoes] : []),
    "• Contatos recebidos: " + semana.contatos,
    "• Visitas agendadas: " + semana.visitas_agendadas,
    "• Visitas realizadas: " + semana.visitas_realizadas,
    "• Propostas recebidas: " + semana.propostas,
    ...(semana.percepcoes.trim() ? ["", "Observações: " + semana.percepcoes.trim()] : []),
    ...(semana.proximos_passos.trim() ? ["", "Próximos passos: " + semana.proximos_passos.trim()] : []),
    "",
    "Permanecemos à disposição!"
  ];
  return linhas.join("\n");
}
