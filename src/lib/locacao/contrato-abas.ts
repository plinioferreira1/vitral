export const ABAS_CONTRATO = [
  { id: "resumo", label: "Visão geral", ancora: "resumo-contrato", destinos: ["resumo-contrato"] },
  { id: "encargos", label: "Encargos", ancora: "contas-contrato", destinos: ["contas-contrato", "condominio-contrato"] },
  { id: "documentos", label: "Documentos", ancora: "documentos-contrato", destinos: ["documentos-contrato", "emails-contrato"] },
  { id: "dados", label: "Dados do contrato", ancora: "dados-contrato", destinos: ["dados-contrato", "gestao-contrato"] },
  { id: "rescisao", label: "Rescisão", ancora: "rescisao-contrato", destinos: ["rescisao-contrato"] },
] as const;

export type AbaContrato = (typeof ABAS_CONTRATO)[number]["id"];

/** Mantém os links antigos de notificações, quadro de rescisões e controle de débitos. */
export function abaDaAncoraContrato(hash: string): AbaContrato {
  const ancora = hash.replace(/^#/, "");
  return ABAS_CONTRATO.find(aba => aba.destinos.some(destino => destino === ancora))?.id ?? "resumo";
}
