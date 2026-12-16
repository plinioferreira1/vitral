import { describe, expect, it } from "vitest";
import { MODALIDADES_LOCACAO, validarDadosProprietarioServidor, camposVisiveis, validarContas, validarDadosProprietario, nomeObjetoConta, LIMITE_CONTA, rotuloAnexo } from "./campos";

describe("ficha de captação", () => {
  it("exige os dados de repasse e aceita Pix opcional", () => {
    const dados={ titular_conta:"Pessoa de teste", documento_titular:"529.982.247-25", banco:"Banco de exemplo", agencia:"0001", conta:"123-X", tipo_conta:"Corrente" };
    expect(validarDadosProprietario(dados,2).erros).toEqual([]);
    expect(validarDadosProprietario({...dados,conta:""},2).erros).toContain("Conta com dígito");
    expect(validarDadosProprietario({...dados,tipo_conta:"outro"},2).erros).toContain("Tipo de conta");
  });
  it("não grava campo arbitrário ou dados do tipo de pessoa que não se aplica", () => {
    const r=validarDadosProprietario({tipo_pessoa:"Pessoa jurídica",cpf:"529.982.247-25",nao_permitido:"segredo"},0);
    expect(r.dados).not.toHaveProperty("cpf");
    expect(r.dados).not.toHaveProperty("nao_permitido");
    expect(camposVisiveis(0,r.dados).map(c=>c.chave)).toContain("cnpj");
    expect(r.erros).toContain("CNPJ");
  });
  it("autoriza apenas as cinco categorias de contas e um arquivo por tipo", () => {
    const docs=[{tipo:"neoenergia",nome:"conta.pdf",mime:"application/pdf",tamanho:200},{tipo:"caesb",nome:"agua.jpg",mime:"image/jpeg",tamanho:300},{tipo:"gas",nome:"gas.png",mime:"image/png",tamanho:400},{tipo:"condominio",nome:"condominio.pdf",mime:"application/pdf",tamanho:100},{tipo:"iptu",nome:"iptu.pdf",mime:"application/pdf",tamanho:100}];
    expect(validarContas(docs)).toHaveLength(5);
    expect(nomeObjetoConta(docs[1])).toBe("caesb.jpg");
    expect(validarContas([])).toEqual([]);
    expect(validarContas([docs[0],docs[0]])).toBeNull();
    expect(validarContas([{...docs[0],tipo:"../../outra"}])).toBeNull();
    expect(validarContas([{...docs[0],mime:"text/html"}])).toBeNull();
    expect(validarContas([{...docs[0],tamanho:LIMITE_CONTA+1}])).toBeNull();
  });
  it("aceita o documento com foto (frente e verso) junto com as contas", () => {
    const docs=[{tipo:"documento_frente",nome:"rg-frente.jpg",mime:"image/jpeg",tamanho:500},{tipo:"documento_verso",nome:"rg-verso.jpg",mime:"image/jpeg",tamanho:500},{tipo:"neoenergia",nome:"conta.pdf",mime:"application/pdf",tamanho:200}];
    expect(validarContas(docs)?.map(d=>d.tipo)).toEqual(["documento_frente","documento_verso","neoenergia"]);
    expect(nomeObjetoConta(docs[0])).toBe("documento_frente.jpg");
    expect(rotuloAnexo("documento_verso")).toBe("Documento com foto — verso");
    expect(validarContas([...docs,docs[0]])).toBeNull();
  });
  it("exige a modalidade de locação e só aceita Tradicional ou Garantida", () => {
    const base={imovel:"SQS 100 Bloco A apto 101",tipo_imovel:"Apartamento",finalidade:"Residencial",situacao:"Desocupado"};
    expect(validarDadosProprietario(base,1).erros).toContain("Modalidade de locação");
    expect(validarDadosProprietario({...base,modalidade_locacao:"Outra"},1).erros).toContain("Modalidade de locação");
    expect(validarDadosProprietario({...base,modalidade_locacao:"Garantida"},1).erros).toEqual([]);
    expect(MODALIDADES_LOCACAO.map(m=>m.valor)).toEqual(["Tradicional","Garantida"]);
  });
  it("servidor aceita ficha da tela antiga sem modalidade, mas não valor inválido", () => {
    const base={imovel:"SQS 100 Bloco A apto 101",tipo_imovel:"Apartamento",finalidade:"Residencial",situacao:"Desocupado"};
    const r=validarDadosProprietarioServidor(base);
    expect(r.erros).not.toContain("Modalidade de locação");
    expect(r.dados).not.toHaveProperty("modalidade_locacao");
    expect(validarDadosProprietarioServidor({...base,modalidade_locacao:"Outra"}).erros).toContain("Modalidade de locação");
    expect(validarDadosProprietarioServidor({...base,modalidade_locacao:"Garantida"}).dados.modalidade_locacao).toBe("Garantida");
  });
});
