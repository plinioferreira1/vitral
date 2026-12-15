import { describe,expect,it } from "vitest";
import { calcularReajuste, etapaValida, situacaoSeguro, tipoValido, saldoDeclarado } from "./operacao";
describe("Operação de locação",()=>{
 it("calcula reajuste sobre aluguel em centavos sem encargos",()=>{expect(calcularReajuste(600000,"6,265")).toBe(637590); expect(calcularReajuste(580000,"-2")).toBe(568400);});
 it("recusa dados inválidos",()=>{expect(calcularReajuste(1000,"")).toBeNull();expect(calcularReajuste(1000,"-100")).toBeNull();expect(calcularReajuste(10.2,"5")).toBeNull();expect(tipoValido("constructor")).toBe(false);});
 it("restringe os estados ao fluxo",()=>{expect(etapaValida("manutencao","execucao")).toBe(true);expect(etapaValida("seguro","execucao")).toBe(false);});
 it("distingue saldo desconhecido de zero e calcula eventos declarados",()=>{expect(saldoDeclarado([])).toBeNull();expect(saldoDeclarado([{tipo:"deposito",valor_centavos:930000},{tipo:"devolucao",valor_centavos:930000}])).toBe(0);expect(saldoDeclarado([{tipo:"devolucao",valor_centavos:100}])).toBe(-100);});
 it("não presume seguro vigente quando faltam datas",()=>{expect(situacaoSeguro(null,"2027-01-01","2026-12-15","2027-01-14")).toBe("Sem datas comprovadas");expect(situacaoSeguro("2025-01-01","2026-12-14","2026-12-15","2027-01-14")).toBe("Vencido");expect(situacaoSeguro("2026-01-01","2027-01-01","2026-12-15","2027-01-14")).toBe("Vence em breve");});
});