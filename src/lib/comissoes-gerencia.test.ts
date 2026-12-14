import { describe, expect, it } from "vitest";
import {
  comissoesDaPessoa, filtrarGerencia, lerFiltroGerencia, nomesExternos, resumoGerencia, sugerirExternos,
  type LinhaComissaoVenda,
} from "./comissoes-gerencia";

const l = (x: Partial<LinhaComissaoVenda>): LinhaComissaoVenda => ({
  id: "c", processo_id: "p1", beneficiario_id: null, beneficiario_nome: null, tipo_beneficiario: "corretor",
  valor_previsto: 1000, valor_recebido: 0, data_prevista: null, data_recebida: null, status: "0% pago",
  parcela_numero: null, parcela_total: null, ...x,
});

const linhas = [
  l({ id: "1", processo_id: "p1", beneficiario_id: "corretor-plinio", valor_previsto: 1000, valor_recebido: 500, status: "50% pago" }),
  l({ id: "2", processo_id: "p2", tipo_beneficiario: "externo", beneficiario_nome: "PLINIO HENRIQUE FERREIRA ASSESSORIA IMOBILIARIA LTDA", valor_previsto: "2000.50", valor_recebido: null }),
  l({ id: "3", processo_id: "p3", tipo_beneficiario: "externo", beneficiario_nome: "Plínio Henrique Ferreira Assessoria Imobiliária Ltda.", valor_previsto: 300, valor_recebido: 300, status: "100% pago" }),
  l({ id: "4", processo_id: "p4", beneficiario_id: "outro-corretor" }),
  l({ id: "5", processo_id: "p5", tipo_beneficiario: "externo", beneficiario_nome: "Imobiliária Parceira" }),
  l({ id: "6", processo_id: "p6", beneficiario_id: "corretor-plinio", status: "cancelada", valor_previsto: 9999 }),
];

describe("comissões da gerência", () => {
  it("lista os externos sem repetir grafias e sugere os que têm o primeiro e o último nome da conta", () => {
    const externos = nomesExternos(linhas);
    expect(externos).toHaveLength(2);
    expect(sugerirExternos("Plínio Ferreira", externos)).toHaveLength(1);
    expect(sugerirExternos("Plínio Ferreira", externos)[0]).toMatch(/PLINIO HENRIQUE/i);
    expect(sugerirExternos("Ana", externos)).toEqual([]);
    expect(sugerirExternos("Jefté Sousa", externos)).toEqual([]);
  });
  it("junta comissões pelo cadastro de corretor e pelos externos escolhidos (qualquer grafia)", () => {
    const meus = comissoesDaPessoa(linhas, new Set(["corretor-plinio"]), ["PLINIO HENRIQUE FERREIRA ASSESSORIA IMOBILIARIA LTDA"]);
    expect(meus.map((x) => x.id)).toEqual(["1", "2", "3", "6"]);
    expect(comissoesDaPessoa(linhas, new Set(["corretor-plinio"]), []).map((x) => x.id)).toEqual(["1", "6"]);
  });
  it("totaliza em centavos, sem as canceladas, e conta vendas distintas", () => {
    const meus = comissoesDaPessoa(linhas, new Set(["corretor-plinio"]), ["PLINIO HENRIQUE FERREIRA ASSESSORIA IMOBILIARIA LTDA"]);
    expect(resumoGerencia(meus)).toEqual({ previsto: 3300.5, recebido: 800, aReceber: 2500.5, vendas: 3, semValor: 0 });
  });
  it("filtra por situação e aceita só filtros conhecidos", () => {
    expect(filtrarGerencia(linhas, "a_receber").map((x) => x.id)).toEqual(["1", "2", "4", "5"]);
    expect(filtrarGerencia(linhas, "pagas").map((x) => x.id)).toEqual(["3"]);
    expect(filtrarGerencia(linhas, "canceladas").map((x) => x.id)).toEqual(["6"]);
    expect(lerFiltroGerencia("pagas")).toBe("pagas");
    expect(lerFiltroGerencia("x")).toBe("todas");
  });
});
