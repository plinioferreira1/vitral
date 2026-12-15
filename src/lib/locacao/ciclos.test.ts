import { expect, it } from "vitest";
import { referenciaValida } from "./ciclos";

it("só renova o vencimento vigente para uma data posterior", () => {
  const validar = (fim:string, novo:string) => referenciaValida("renovacao","2026-12-03",null,fim,novo);
  expect(validar("2026-12-03","2027-12-03")).toBe(true);
  expect(validar("2026-12-03","2026-12-03")).toBe(false);
  expect(validar("2026-12-04","2027-12-03")).toBe(false);
  expect(validar("2026-12-03","")).toBe(false);
});
it("rejeita o início do contrato e referências fora do aniversário", () => {
  const validar = (dia:string) => referenciaValida("reajuste",dia,"2025-12-03",null,"");
  expect(validar("2025-12-03")).toBe(false);
  expect(validar("2026-12-04")).toBe(false);
  expect(validar("2026-12-03")).toBe(true);
});
