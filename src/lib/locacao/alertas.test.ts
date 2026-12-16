import { it, expect } from "vitest";
import { alertasCarteira } from "./alertas";
const contratos=[{id:"a",numero:"101"},{id:"b",numero:"102"}];
const ap=(referencia:string,prazo:string)=>({contrato_id:"a",referencia,prazo});
const lista=(...apolices:ReturnType<typeof ap>[])=>alertasCarteira(contratos,apolices,[],[],"2026-12-15","2027-01-14");
it("separa ausência de cadastro, apólice vencida e limite de 30 dias",()=>{
  expect(lista().semSeguro).toBe(2);
  expect(lista(ap("2025-01-01","2026-12-14")).seguros[0].detalhe).toBe("Apólice vencida");
  expect(lista(ap("2026-01-01","2027-01-14")).seguros).toHaveLength(1);
  expect(lista(ap("2026-01-01","2027-01-15")).seguros).toHaveLength(0);
});
it("só suprime o aviso quando há continuação da cobertura",()=>{
  const atual=ap("2026-01-01","2026-12-31");
  expect(lista(atual,ap("2027-01-01","2027-12-31")).seguros).toHaveLength(0);
  expect(lista(atual,ap("2027-01-02","2027-12-31")).seguros[0].data).toBe("2026-12-31");
});
it("filtra contratos inativos e separa pendências de pagamento e conferência",()=>{
  const conta={id:"x",contrato_id:"a",tipo:"iptu",vencimento:"2026-12-14",competencia:"2026-12-01"};
  const r=alertasCarteira(contratos,[],[conta,{...conta,contrato_id:"inativo"}],
    [{...conta,tipo:"condominio",status:"aguardando_administradora"}],"2026-12-15","2027-01-14");
  expect(r.encargos).toHaveLength(1);
  expect(r.encargos[0].detalhe).toContain("em atraso");
  expect(r.conferencias[0].detalhe).toContain("Aguardando resposta");
});
