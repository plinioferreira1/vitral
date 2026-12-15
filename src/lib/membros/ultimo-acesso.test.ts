import { describe, expect, it } from "vitest";
import { compararPorAcesso, diasDesde, ultimoAcesso } from "./ultimo-acesso";

const AGORA = "2026-12-15T19:22:00Z"; // 16:22 em Brasília

describe("ultimoAcesso", () => {
  it("hoje mostra a hora de Brasília", () => {
    expect(ultimoAcesso("2026-12-15T13:05:00Z", AGORA).rotulo).toBe("Hoje, 10:05");
  });
  it("ontem considera o dia de Brasília, não o UTC", () => {
    // 01:30 UTC de 15/12 = 22:30 de 14/12 em Brasília
    expect(ultimoAcesso("2026-12-15T01:30:00Z", AGORA).rotulo).toBe("Ontem, 22:30");
  });
  it("menos de uma semana mostra os dias", () => {
    expect(ultimoAcesso("2026-12-10T15:00:00Z", AGORA).rotulo).toBe("Há 5 dias");
  });
  it("mais antigo mostra a data, com ano só se for outro ano", () => {
    expect(ultimoAcesso("2026-10-16T15:00:00Z", AGORA).rotulo).toBe("16/10");
    expect(ultimoAcesso("2025-11-20T15:00:00Z", AGORA).rotulo).toBe("20/11/2025");
  });
  it("destaca quem está há mais de 30 dias sem entrar", () => {
    expect(ultimoAcesso("2026-11-25T15:00:00Z", AGORA).alerta).toBe(false);
    expect(ultimoAcesso("2026-10-16T15:00:00Z", AGORA).alerta).toBe(true);
  });
  it("sem login registrado", () => {
    const u = ultimoAcesso(null, AGORA);
    expect(u.rotulo).toBe("Nunca entrou");
    expect(u.alerta).toBe(true);
    expect(u.dias).toBeNull();
  });
  it("texto completo traz data e hora", () => {
    expect(ultimoAcesso("2026-12-01T12:00:00Z", AGORA).completo).toBe("01/12/2026 às 09:00");
  });
});

describe("diasDesde e ordenação", () => {
  it("conta dias de calendário", () => {
    expect(diasDesde("2026-12-14T23:59:00-03:00", AGORA)).toBe(1);
  });
  it("nunca entrou fica antes de todos", () => {
    const l = ["2026-12-14T10:00:00Z", null, "2026-08-21T10:00:00Z"].sort(compararPorAcesso);
    expect(l).toEqual([null, "2026-08-21T10:00:00Z", "2026-12-14T10:00:00Z"]);
  });
});
