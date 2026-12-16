import { describe, expect, it } from "vitest";
import { cpsDaFichaProprietario } from "./ficha-proprietario";

const PF = {
  tipo_pessoa: "Pessoa física", nome: "Maria da Silva", cpf: "529.982.247-25", rg: "1.234.567 SSP/DF",
  nacionalidade: "Brasileira", profissao: "Médica", estado_civil: "Casado(a)", regime_bens: "Comunhão parcial",
  conjuge: "João da Silva", cpf_conjuge: "111.444.777-35", endereco: "SQS 308 Bloco A apto 101", cep: "70355-010",
  cidade_uf: "Brasília/DF", email: "maria@exemplo.com", imovel: "SQN 210 Bloco B apto 302", matricula: "12345 — 2º Ofício",
  inscricao_iptu: "5012345-6", valor_aluguel: "R$ 3.200,00", modalidade_locacao: "Garantida",
  titular_conta: "Maria da Silva", documento_titular: "529.982.247-25", banco: "Itaú", agencia: "1234", conta: "56789-0", tipo_conta: "Corrente", pix: "maria@exemplo.com",
};

describe("cpsDaFichaProprietario", () => {
  it("leva qualificação, imóvel, aluguel, modalidade e conta de repasse", () => {
    const r = cpsDaFichaProprietario(PF);
    expect(r.contratante).toEqual({
      nome: "Maria da Silva", cpf: "529.982.247-25", rg: "1.234.567 SSP/DF", nacionalidade: "Brasileira", profissao: "Médica",
      estadoCivil: "Casado(a), regime de comunhão parcial", email: "maria@exemplo.com",
      endereco: "SQS 308 Bloco A apto 101, Brasília/DF, CEP 70355-010",
    });
    expect(r.imovel).toEqual({ endereco: "SQN 210 Bloco B apto 302", matricula: "12345 — 2º Ofício", inscricaoIptu: "5012345-6" });
    expect(r.aluguel).toBe("3.200,00");
    expect(r.modalidade).toBe("garantida");
    expect(r.beneficiario).toEqual({ nome: "Maria da Silva", cpf: "529.982.247-25", percentual: "100%", banco: "Itaú", agenciaConta: "Ag. 1234 / C/C 56789-0", pix: "maria@exemplo.com" });
    expect(r.avisos.some(a => a.includes("João da Silva"))).toBe(true);
  });
  it("empresa usa CNPJ e pede conferência do representante", () => {
    const r = cpsDaFichaProprietario({ tipo_pessoa: "Pessoa jurídica", nome: "Imóveis XYZ Ltda", cnpj: "12.345.678/0001-95", representante: "Carlos Souza", cpf_representante: "529.982.247-25", endereco: "SIA Trecho 1" });
    expect(r.contratante.cpf).toBe("12.345.678/0001-95");
    expect(r.contratante.rg).toBe("");
    expect(r.beneficiario.nome).toBe("Imóveis XYZ Ltda");
    expect(r.avisos[0]).toContain("Carlos Souza");
  });
  it("ficha sem modalidade ou sem aluguel avisa o gestor", () => {
    const { modalidade_locacao: _m, valor_aluguel: _v, ...semAlguns } = PF;
    void _m; void _v;
    const r = cpsDaFichaProprietario(semAlguns);
    expect(r.modalidade).toBeNull();
    expect(r.aluguel).toBe("");
    expect(r.avisos.join(" ")).toContain("modalidade");
    expect(r.avisos.join(" ")).toContain("aluguel");
  });
});
