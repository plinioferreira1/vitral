import { describe, expect, it } from "vitest";
import { dataISOValida, inicioSemana, lerContagem, lerValorCentavos, rascunhoFeedback } from "./locacao-anuncios";
describe("anúncios de locação", () => {
  it("normaliza semanas de segunda a domingo e valida datas reais", () => {
    expect(inicioSemana("2026-12-14")).toBe("2026-12-14");
    expect(inicioSemana("2026-12-13")).toBe("2026-12-07");
    expect(dataISOValida("2026-02-30")).toBe(false);
  });
  it("distingue métricas não informadas de zero e rejeita números inválidos", () => {
    expect(lerContagem("",true)).toBeNull();
    expect(lerContagem("0")).toBe(0);
    expect(lerContagem("-1")).toBeUndefined();
    expect(lerContagem("2.5")).toBeUndefined();
    expect(lerContagem("")).toBeUndefined();
    expect(lerValorCentavos("2750,50")).toBe(275050);
  });
  it("não inventa visualizações, observações ou compromissos", () => {
    const texto=rascunhoFeedback({imovel:"Imóvel de teste",proprietario:"Ana"}, {semana_inicio:"2026-12-07",visualizacoes:null,contatos:0,visitas_agendadas:1,visitas_realizadas:0,propostas:0,percepcoes:"",proximos_passos:""});
    expect(texto).toContain("07/12/2026 a 13/12/2026");
    expect(texto).toContain("Contatos recebidos: 0");
    expect(texto).not.toContain("Visualizações");
    expect(texto).not.toContain("Próximos passos");
  });
});
