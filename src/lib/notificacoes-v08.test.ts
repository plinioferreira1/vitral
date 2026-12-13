import { describe, expect, it } from "vitest";
import { contarNotificacoes, filtrarNotificacoes, grupoNotificacao } from "./notificacoes-v08";

const avisos = [
  { origem: "etapa", tipo: "atrasada", etapa: "Liberação de recursos", contexto: "Imóvel Águas Claras", prazo: "Venceu ontem" },
  { origem: "vendas", tipo: "hoje", etapa: "Intermediária", contexto: "Venda", prazo: "Lembrete" },
  { origem: "ferias", tipo: "proxima", etapa: "Férias", contexto: "Solicitação", prazo: "Aviso" },
  { origem: "demanda", tipo: "proxima", etapa: "Conferir minuta", contexto: "Equipe de vendas", prazo: "Demanda da equipe" },
];
describe("notificações V08", () => {
  it("agrupa demanda separadamente sem duplicar os totais", () => {
    expect(contarNotificacoes(avisos)).toEqual({ atrasadas: 1, hoje: 1, proximas: 1, equipe: 1 });
    expect(grupoNotificacao(avisos[3])).toBe("equipe");
  });
  it("filtra por categoria e busca sem acento", () => {
    expect(filtrarNotificacoes(avisos, "prazos", "")).toHaveLength(3);
    expect(filtrarNotificacoes(avisos, "atrasadas", "recursos aguas")).toEqual([avisos[0]]);
    expect(filtrarNotificacoes(avisos, "equipe", "minuta")).toEqual([avisos[3]]);
    expect(filtrarNotificacoes(avisos, "hoje", "minuta")).toEqual([]);
  });
});
