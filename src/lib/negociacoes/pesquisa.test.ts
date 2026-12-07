import { describe, expect, it } from "vitest";
import {
  descreverAcompanhamento,
  diasEntre,
  linkWhatsApp,
  ordemNegociacoes,
  ordenarNegociacoes,
  pendenciasConversao,
  pesquisarNegociacoes,
  possiveisDuplicidades,
  somarDias,
  textoComparavel,
  type Negociacao,
} from "./regras";
import { evolucaoDoValor, lerEvento } from "./historico";

const n = (dados: Partial<Negociacao>): Negociacao => ({
  id: "n",
  tenant_id: "t",
  cliente_nome: "Cliente",
  telefone: "",
  vendedor_nome: "",
  codigo_san: "",
  imovel_endereco: "Imóvel",
  corretor_id: null,
  responsavel_id: "u",
  valor: 100,
  data_abertura: "2026-09-01",
  previsao_fechamento: null,
  proxima_acao: "",
  data_acompanhamento: null,
  observacoes: "",
  situacao: "em_andamento",
  encerrada_em: null,
  fluxo_pagamento: [],
  motivo_perda: null,
  processo_id: null,
  criado_por: "u",
  criado_em: "",
  atualizado_em: "",
  ...dados,
});

describe("pesquisa de negociações", () => {
  const lista = [
    n({ id: "a", cliente_nome: "José Araújo", imovel_endereco: "SQS 308 Bloco C", telefone: "(61) 99876-5432" }),
    n({ id: "b", cliente_nome: "Maria Souza", imovel_endereco: "Águas Claras Rua 12", codigo_san: "1094321", corretor_id: "c1" }),
    n({ id: "c", cliente_nome: "Pedro", imovel_endereco: "Lago Sul", vendedor_nome: "Ana Lúcia", proxima_acao: "Enviar contraproposta" }),
  ];
  const corretor = (id: string) => (id === "c1" ? "Renata Corretora" : undefined);
  const ids = (termo: string) =>
    pesquisarNegociacoes(lista, termo, { corretor, responsavel: () => "Gestor" }).map((x) => x.id);

  it("ignora acentos e maiúsculas e exige todas as palavras", () => {
    expect(ids("jose araujo")).toEqual(["a"]);
    expect(ids("aguas rua")).toEqual(["b"]);
    expect(ids("jose aguas")).toEqual([]);
  });
  it("encontra por código SAN, telefone (com ou sem máscara), vendedor, corretor e próxima ação", () => {
    expect(ids("1094321")).toEqual(["b"]);
    expect(ids("98765432")).toEqual(["a"]);
    expect(ids("99876-5432")).toEqual(["a"]);
    expect(ids("lucia")).toEqual(["c"]);
    expect(ids("renata")).toEqual(["b"]);
    expect(ids("contraproposta")).toEqual(["c"]);
  });
  it("termo vazio devolve a lista inteira", () => {
    expect(ids("   ")).toEqual(["a", "b", "c"]);
  });
  it("normaliza espaços e acentos", () => {
    expect(textoComparavel("  Ágél   Ção ")).toBe("agel cao");
  });
});

describe("ordenação", () => {
  const lista = [
    n({ id: "fut", data_acompanhamento: "2026-12-10", valor: 50, cliente_nome: "bruno", data_abertura: "2026-10-01" }),
    n({ id: "atr", data_acompanhamento: "2026-11-01", valor: 300, cliente_nome: "Álvaro", data_abertura: "2026-08-01" }),
    n({ id: "sem", data_acompanhamento: null, valor: 200, cliente_nome: "Carla", data_abertura: "2026-11-20" }),
    n({ id: "enc", situacao: "convertida", data_acompanhamento: "2026-01-01", valor: 900, cliente_nome: "Daniel", data_abertura: "2026-07-01" }),
  ];
  it("padrão: atrasados primeiro, sem data depois das datadas, encerradas no fim", () => {
    expect(ordenarNegociacoes(lista, "acompanhamento").map((x) => x.id)).toEqual(["atr", "fut", "sem", "enc"]);
  });
  it("por valor, abertura e cliente (sem acento)", () => {
    expect(ordenarNegociacoes(lista, "valor").map((x) => x.id)).toEqual(["enc", "atr", "sem", "fut"]);
    expect(ordenarNegociacoes(lista, "abertura").map((x) => x.id)).toEqual(["sem", "fut", "atr", "enc"]);
    expect(ordenarNegociacoes(lista, "cliente").map((x) => x.id)).toEqual(["atr", "fut", "sem", "enc"]);
  });
  it("não altera a lista original e aceita só ordens conhecidas", () => {
    const copia = [...lista];
    ordenarNegociacoes(lista, "valor");
    expect(lista).toEqual(copia);
    expect(ordemNegociacoes("valor")).toBe("valor");
    expect(ordemNegociacoes("drop table")).toBe("acompanhamento");
  });
});

describe("datas do acompanhamento", () => {
  it("conta dias sem depender de fuso", () => {
    expect(diasEntre("2026-11-30", "2026-12-01")).toBe(1);
    expect(diasEntre("2026-12-01", "2026-11-28")).toBe(-3);
    expect(somarDias("2026-12-30", 3)).toBe("2027-01-02");
    expect(somarDias("2028-02-28", 1)).toBe("2028-02-29");
  });
  it("descreve atraso, hoje, amanhã, futuro, sem data e encerrada", () => {
    const hoje = "2026-12-01";
    expect(descreverAcompanhamento({ situacao: "em_andamento", data_acompanhamento: "2026-11-30" }, hoje)).toEqual({ texto: "Atrasado há 1 dia (30/11/2026)", tom: "atrasado" });
    expect(descreverAcompanhamento({ situacao: "em_andamento", data_acompanhamento: "2026-11-21" }, hoje).texto).toBe("Atrasado há 10 dias (21/11/2026)");
    expect(descreverAcompanhamento({ situacao: "em_andamento", data_acompanhamento: hoje }, hoje).tom).toBe("hoje");
    expect(descreverAcompanhamento({ situacao: "em_andamento", data_acompanhamento: "2026-12-02" }, hoje).texto).toBe("Amanhã (02/12/2026)");
    expect(descreverAcompanhamento({ situacao: "em_andamento", data_acompanhamento: "2026-12-08" }, hoje).texto).toBe("Em 7 dias (08/12/2026)");
    expect(descreverAcompanhamento({ situacao: "em_andamento", data_acompanhamento: null }, hoje).tom).toBe("sem_data");
    expect(descreverAcompanhamento({ situacao: "perdida", data_acompanhamento: "2026-11-01" }, hoje).tom).toBe("encerrada");
  });
});

describe("duplicidades", () => {
  const lista = [
    n({ id: "1", cliente_nome: "João da Silva", imovel_endereco: "SQN 210 Bloco A apto 101" }),
    n({ id: "2", cliente_nome: "Outro", imovel_endereco: "Outro", codigo_san: "777" }),
    n({ id: "3", cliente_nome: "joao da silva", imovel_endereco: "SQN 210 BLOCO A APTO 101", situacao: "perdida" }),
  ];
  it("avisa mesmo cliente + imóvel (sem acento/maiúsculas) e mesmo código SAN, só entre abertas", () => {
    expect(possiveisDuplicidades(lista, { cliente_nome: "JOAO DA SILVA", imovel_endereco: "sqn 210  bloco a apto 101" }).map((x) => x.id)).toEqual(["1"]);
    expect(possiveisDuplicidades(lista, { cliente_nome: "X", imovel_endereco: "Y", codigo_san: " 777 " }).map((x) => x.id)).toEqual(["2"]);
  });
  it("não compara a negociação com ela mesma nem campos vazios", () => {
    expect(possiveisDuplicidades(lista, { id: "1", cliente_nome: "João da Silva", imovel_endereco: "SQN 210 Bloco A apto 101" })).toEqual([]);
    expect(possiveisDuplicidades(lista, { cliente_nome: "", imovel_endereco: "", codigo_san: "" })).toEqual([]);
    // mesmo cliente com o imóvel escrito de outro jeito também avisa
    expect(possiveisDuplicidades(lista, { cliente_nome: "JOÃO  DA SILVA", imovel_endereco: "Outro endereço" }).map((x) => x.id)).toEqual(["1"]);
  });
});

describe("pendências para fechar a venda", () => {
  it("espelha as exigências do banco: vendedor, valor positivo e modelo ativo", () => {
    expect(pendenciasConversao({ vendedor_nome: "V", valor: 1 }, true)).toEqual([]);
    expect(pendenciasConversao({ vendedor_nome: "  ", valor: 0 }, false)).toHaveLength(3);
  });
});

describe("WhatsApp", () => {
  it("monta link só para telefones brasileiros válidos", () => {
    expect(linkWhatsApp("(61) 99876-5432")).toBe("https://wa.me/5561998765432");
    expect(linkWhatsApp("+55 61 3333-4444")).toBe("https://wa.me/556133334444");
    expect(linkWhatsApp("123")).toBeNull();
    expect(linkWhatsApp("")).toBeNull();
    expect(linkWhatsApp("44 61 99876-5432")).toBeNull();
  });
});

describe("histórico legível", () => {
  const base = { valor: 500000, cliente_nome: "Cliente", responsavel_id: "u1", corretor_id: null, data_acompanhamento: null, proxima_acao: "" };
  const nomes = (_campo: string, id: string) => (id === "u1" ? "Ana" : id === "u2" ? "Bia" : undefined);

  it("mostra mudanças de valor como alteração de valor, com antes e depois", () => {
    const e = lerEvento("Edição", { antes: base, depois: { ...base, valor: 480000, data_acompanhamento: "2026-12-05" } }, nomes);
    expect(e.tipo).toBe("valor");
    expect(e.mudancas.map((m) => m.campo)).toEqual(["valor", "data_acompanhamento"]);
    expect(e.mudancas[0].antes).toContain("500.000,00");
    expect(e.mudancas[0].depois).toContain("480.000,00");
    expect(e.mudancas[1]).toMatchObject({ antes: "—", depois: "05/12/2026" });
  });
  it("traduz responsável e corretor pelo nome e ignora campos técnicos", () => {
    const e = lerEvento("Edição", { antes: { ...base, atualizado_em: "1" }, depois: { ...base, responsavel_id: "u2", atualizado_em: "2" } }, nomes);
    expect(e.tipo).toBe("edicao");
    expect(e.mudancas).toEqual([{ campo: "responsavel_id", rotulo: "Responsável", antes: "Ana", depois: "Bia" }]);
  });
  it("trata cadastro, conversão, perda, sem alterações e dados inesperados", () => {
    expect(lerEvento("Cadastro", { antes: null, depois: base }).resumo).toContain("500.000,00");
    expect(lerEvento("Conversão em processo", {}).tipo).toBe("conversao");
    expect(lerEvento("Perda", { motivo: "Crédito recusado" }).resumo).toBe("Motivo: Crédito recusado");
    expect(lerEvento("Edição", { antes: base, depois: { ...base } }).titulo).toBe("Gravação sem alterações");
    expect(lerEvento("Edição", "lixo").tipo).toBe("outro");
  });
  it("monta a evolução do valor sem repetir valores iguais em sequência", () => {
    const eventos = [
      { acao: "Edição", criado_em: "2026-11-03", dados: { antes: base, depois: { ...base, valor: 480000 } } },
      { acao: "Cadastro", criado_em: "2026-11-01", dados: { antes: null, depois: base } },
      { acao: "Edição", criado_em: "2026-11-02", dados: { antes: base, depois: base } },
      { acao: "Perda", criado_em: "2026-11-04", dados: { motivo: "x" } },
    ];
    expect(evolucaoDoValor(eventos).map((p) => p.valor)).toEqual([500000, 480000]);
  });
});

describe("histórico do fluxo de pagamento", () => {
  it("mostra a mudança do fluxo e ignora registros antigos sem a coluna", () => {
    const antes = { valor: 500000, fluxo_pagamento: [] };
    const depois = { valor: 500000, fluxo_pagamento: [{ tipo: "fgts", valor_centavos: 5000000 }] };
    const e = lerEvento("Edição", { antes, depois });
    expect(e.mudancas.map((m) => m.campo)).toEqual(["fluxo_pagamento"]);
    expect(e.mudancas[0].antes).toBe("—");
    expect(e.mudancas[0].depois.replace(/\s/g, " ")).toBe("FGTS R$ 50.000,00");
    // retrato de antes da migração (sem a chave) vs. lista vazia: não é mudança
    expect(lerEvento("Edição", { antes: { valor: 1 }, depois: { valor: 1, fluxo_pagamento: [] } }).mudancas).toEqual([]);
  });
});
