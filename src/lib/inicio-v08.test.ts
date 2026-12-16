import { describe, expect, it } from "vitest";
import { classificarContratos, separarCompromissos, somarCompromissos } from "./inicio-v08";
describe("acompanhamento preventivo do início", () => {
  const c = (id: string, inicio: string | null, fim: string | null) => ({ id, numero: id, vigencia_inicio: inicio, vigencia_fim: fim, imoveis: null });
  it("considera aniversários anuais, não o primeiro mês, e renovações nos próximos 60 dias inclusive", () => {
    const r = classificarContratos([c("a","2025-12-05","2027-02-08"),c("b","2026-12-01","2027-02-09"),c("c",null,null),c("d","2024-11-01","2026-12-09")],"2026-12-10");
    expect(r.reajustes.map(x=>x.id)).toEqual(["a"]);
    expect(r.renovacoes.map(x=>x.id)).toEqual(["a"]);
    expect([r.semInicio,r.semFim]).toEqual([1,1]);
  });
  it("separa próximos reajustes, vigências vencidas e dados faltantes sem simular datas", () => {
    const r = classificarContratos([c("a","2025-01-10","2029-01-10"),c("b",null,null),c("c","2024-01-10","2026-12-01"),c("d","2026-12-01","2029-06-01")],"2026-12-14");
    expect(r.proximosReajustes.map(x=>x.id)).toEqual(["a","c"]);
    expect(r.vencidos.map(x=>x.id)).toEqual(["c"]);
    expect(r.semDatas.map(x=>x.id)).toEqual(["b"]);
    expect(r.total).toBe(4);
  });
  it("preserva os papéis reais de locador e locatário nas duas listas", () => {
    const contrato = { ...c("a","2025-12-05","2027-02-08"), locador: { nome: "Proprietária" }, locatario: { nome: "Inquilino" } };
    const r = classificarContratos([contrato], "2026-12-10");
    expect(r.reajustes[0].partes).toEqual([{ rotulo: "Locador", nome: "Proprietária" }, { rotulo: "Locatário", nome: "Inquilino" }]);
    expect(r.renovacoes[0].partes).toEqual(r.reajustes[0].partes);
  });
  it("ajusta aniversário de 29 de fevereiro para o último dia do mês", () => {
    expect(classificarContratos([c("a","2024-02-29",null)],"2027-02-01").reajustes[0].data).toBe("2027-02-28");
  });
  it("separa vencimentos e desconta baixas parciais, sem contar lançamentos fora da janela", () => {
    const l = (id:string,vencimento:string,valor:number,baixa=0) => ({id,descricao:id,tipo:"despesa" as const,vencimento,valor,financeiro_baixas:[{valor:baixa}]});
    const r = separarCompromissos([l("a","2026-12-10",200,50),l("b","2026-12-09",100),l("c","2026-12-17",50),l("d","2026-12-18",20),l("e","2026-12-10",50,50)],"2026-12-10");
    expect(somarCompromissos(r.hoje)).toBe(150);
    expect(r.vencidos.map(x=>x.id)).toEqual(["b"]);
    expect(r.proximos.map(x=>x.id)).toEqual(["c"]);
  });
});

describe("confirmação por ciclo", () => {
  const contrato = { id:"a", numero:"401", vigencia_inicio:"2025-12-20", vigencia_fim:"2027-01-10", imoveis:null };
  const baixas = [{ contrato_id:"a", referencia:"2026-12-20" }];
  it("retira apenas o reajuste confirmado, inclusive antecipado, e mantém a renovação", () => {
    const r = classificarContratos([contrato,{...contrato,id:"b"}],"2026-12-15",baixas);
    expect(r.reajustes.map(x=>x.id)).toEqual(["b"]);
    expect(r.realizados?.[0].data).toBe("2027-12-20");
    expect(r.renovacoes).toHaveLength(2);
    expect(classificarContratos([contrato],"2026-11-20",baixas).proximosReajustes).toHaveLength(0);
    expect(classificarContratos([contrato],"2027-12-01",baixas).reajustes[0].data).toBe("2027-12-20");
  });
  it("calcula 29/02 pelo dia original e respeita a mudança de ano", () => {
    const c = {...contrato,vigencia_inicio:"2024-02-29"};
    const r = classificarContratos([c],"2026-12-31",[{contrato_id:"a",referencia:"2027-02-28"}]);
    expect(r.proximosReajustes).toHaveLength(0);
    expect(r.realizados?.[0].data).toBe("2028-02-29");
  });
});

it("preserva o aniversário de contratos indeterminados sem alertar vencimento ou fim ausente",()=>{
  const c={id:"a",numero:"Sala",imoveis:null,prazo_indeterminado:true,vigencia_inicio:"2023-12-12",vigencia_fim:"2025-12-12"};
  const a=classificarContratos([c,{...c,id:"b",vigencia_fim:null},{...c,id:"c",vigencia_fim:"2027-01-01"}],"2026-12-01");
  expect(a.indeterminados).toHaveLength(3);
  expect(a.reajustes).toHaveLength(3);
  expect([...a.renovacoes,...a.vencidos,...a.semDatas]).toEqual([]);
  expect(a.semFim).toBe(0);
});
