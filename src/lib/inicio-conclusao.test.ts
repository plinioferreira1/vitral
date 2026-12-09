import { describe, expect, it } from "vitest";
import { avaliarConclusaoVenda, filtrarAvisosInicio } from "./inicio-conclusao";

describe("alerta contratual do Início", () => {
  const etapa = (nome: string, status: string, data_prevista: string | null = null) => ({ nome, status, data_prevista });
  it("não acusa atraso quando chaves e pagamento já foram concluídos e só resta registro", () => {
    expect(avaliarConclusaoVenda("2026-11-09", [
      etapa("Escritura + Intermediária", "concluida"),
      etapa("Entrega de Chaves", "concluida"),
      etapa("Registro", "pendente"),
    ], "2026-12-09").urgente).toBe(false);
  });
  it("não acusa atraso quando entrega tem prazo posterior expresso", () => {
    expect(avaliarConclusaoVenda("2026-11-30", [
      etapa("Registro", "concluida"), etapa("Liberação de Recursos Bancários", "concluida"),
      etapa("Entrega de Chaves", "pendente", "2027-01-22"),
    ], "2026-12-09").urgente).toBe(false);
  });
  it("exibe finalização pendente em atraso", () => {
    const result = avaliarConclusaoVenda("2026-11-17", [
      etapa("Registro", "concluida"),
      etapa("Liberação de Recursos Bancários", "pendente", "2026-12-04"),
      etapa("Entrega de Chaves", "pendente"),
    ], "2026-12-09");
    expect(result.urgente).toBe(true);
    expect(result.motivo).toContain("Liberação de Recursos");
  });
  it("exibe os processos com entrega e recursos pendentes sem data futura específica", () => {
    for (const data of ["2026-12-08", "2026-12-07"]) {
      expect(avaliarConclusaoVenda(data, [
        etapa("Registro", "pendente"), etapa("Liberação de Recursos Bancários", "pendente"), etapa("Entrega de Chaves", "pendente"),
      ], "2026-12-09").urgente).toBe(true);
    }
  });
  it("não gera alerta se ainda não venceu ou não há etapa final identificada", () => {
    expect(avaliarConclusaoVenda("2026-12-16", [etapa("Entrega de Chaves", "pendente")], "2026-12-09").urgente).toBe(false);
    expect(avaliarConclusaoVenda("2026-12-01", [etapa("Registro", "pendente")], "2026-12-09").urgente).toBe(false);
  });
  it("não avisa conferência condominial antes do dia 15", () => {
    const avisos = [{ chave: "cond" }, { chave: "debito" }, { chave: "iptu" }];
    expect(filtrarAvisosInicio(avisos, "2026-12-09")).toEqual(avisos.slice(1));
    expect(filtrarAvisosInicio(avisos, "2026-12-15")).toEqual(avisos);
  });
});
