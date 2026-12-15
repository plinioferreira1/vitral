import { describe, expect, it } from "vitest";
import {
  anexoConfere,
  aplicarCampos,
  camposDesconhecidos,
  caminhoAnexo,
  caminhoAnexoValido,
  erroAnexos,
  erroComunicado,
  filtrarDestinatarios,
  mensagemHtml,
  mensagemFormatada,
  textoSimplesComunicado,
  montarDestinatarios,
  normalizarEmail,
  normalizarEmails,
  separarEmails,
  type ContratoComunicado,
} from "./comunicados";

const contratos: ContratoComunicado[] = [
  {
    id: "c1", numero: "101", endereco: "SQS 413 Bloco A apto 101", condominio: "Bloco A",
    locador: { cliente_id: "p1", nome: "Maria Souza", email: "Maria@Exemplo.com " },
    locatarios: [{ cliente_id: "i1", nome: "joão silva", email: "joao@exemplo.com" }, { cliente_id: "i2", nome: "Ana Lima", email: "" }],
  },
  {
    id: "c2", numero: "202", endereco: "Rua 10 casa 5", condominio: "",
    locador: { cliente_id: "p1", nome: "Maria Souza", email: "maria@exemplo.com" },
    locatarios: [{ cliente_id: "i3", nome: "Carlos Dias", email: "maria@exemplo.com" }],
  },
  { id: "c3", numero: "303", endereco: "Rua 2", condominio: "", locador: null, locatarios: [{ cliente_id: "i4", nome: "Bia", email: "bia@exemplo" }] },
];

describe("destinatários do comunicado", () => {
  const r = montarDestinatarios(contratos);

  it("um e-mail por pessoa, juntando contratos e papéis", () => {
    expect(r.destinatarios.map((d) => d.email)).toEqual(["joao@exemplo.com", "maria@exemplo.com"]);
    const maria = r.destinatarios.find((d) => d.email === "maria@exemplo.com")!;
    expect(maria.contratos.map((c) => c.id)).toEqual(["c1", "c2"]);
    expect(maria.papeis).toEqual(["proprietario", "inquilino"]);
  });

  it("separa quem não tem e-mail válido", () => {
    expect(r.semEmail.map((s) => s.nome)).toEqual(["Ana Lima", "Bia"]);
    expect(normalizarEmail(" X@Y.COM ")).toBe("x@y.com");
    expect(normalizarEmail("a@b")).toBeNull();
    expect(normalizarEmail("a@b.com, c@d.com")).toBeNull();
  });

  it("cadastro com mais de uma pessoa: todos os e-mails no mesmo envio", () => {
    expect(normalizarEmails("Joao@x.com / ana@y.com")).toBe("ana@y.com, joao@x.com");
    expect(normalizarEmails("a@x.com; a@x.com, b@y.com")).toBe("a@x.com, b@y.com");
    expect(normalizarEmails("a@x.com / sem email")).toBe("a@x.com");
    expect(normalizarEmails(" / ")).toBeNull();
    expect(separarEmails("a@x.com, b@y.com")).toEqual(["a@x.com", "b@y.com"]);
    const r = montarDestinatarios([{ id: "c9", numero: "9", endereco: "X", condominio: "", locador: { cliente_id: "p9", nome: "Casal", email: "b@y.com / a@x.com" }, locatarios: [] }]);
    expect(r.destinatarios[0].email).toBe("a@x.com, b@y.com");
    expect(r.semEmail).toEqual([]);
  });

  it("filtra por público, condomínio e busca sem acento", () => {
    expect(filtrarDestinatarios(r.destinatarios, { publico: "proprietarios" }).map((d) => d.email)).toEqual(["maria@exemplo.com"]);
    expect(filtrarDestinatarios(r.destinatarios, { publico: "inquilinos" })).toHaveLength(2);
    expect(filtrarDestinatarios(r.destinatarios, { publico: "todos", busca: "JOAO 413" }).map((d) => d.email)).toEqual(["joao@exemplo.com"]);
    expect(filtrarDestinatarios(r.destinatarios, { publico: "todos", condominio: "Bloco A" })).toHaveLength(2);
  });
});

describe("campos personalizados", () => {
  it("troca nome, primeiro nome, endereço e contrato", () => {
    const d = { nome: "joão silva", contratos: [{ id: "c1", numero: "101", endereco: "SQS 413", condominio: "" }] };
    expect(aplicarCampos("Olá, {primeiro_nome}! Imóvel {endereco} (contrato {contrato}) — {nome}", d)).toBe("Olá, João! Imóvel SQS 413 (contrato 101) — joão silva");
  });

  it("vários contratos viram lista com 'e'", () => {
    const d = { nome: "Maria", contratos: [{ id: "1", numero: "1", endereco: "A", condominio: "" }, { id: "2", numero: "2", endereco: "B", condominio: "" }, { id: "3", numero: null, endereco: "C", condominio: "" }] };
    expect(aplicarCampos("{endereco} / {contrato}", d)).toBe("A, B e C / 1 e 2");
  });

  it("aponta campo escrito errado", () => {
    expect(camposDesconhecidos("Olá {Nome}, {endereço} {nome}")).toEqual(["{Nome}", "{endereço}"]);
    expect(erroComunicado({ assunto: "Aviso", mensagem: "Oi {Nome}", quantidade: 1 })).toContain("{Nome}");
    expect(erroComunicado({ assunto: "", mensagem: "x", quantidade: 1 })).toBe("Escreva o assunto do e-mail.");
    expect(erroComunicado({ assunto: "A", mensagem: "x", quantidade: 0 })).toBe("Marque pelo menos uma pessoa.");
    expect(erroComunicado({ assunto: "A", mensagem: "Oi {primeiro_nome}", quantidade: 3 })).toBeNull();
  });
});

describe("anexos", () => {
  it("limites de quantidade, formato e tamanho", () => {
    expect(erroAnexos([{ name: "a.pdf", size: 100 }])).toBeNull();
    expect(erroAnexos([{ name: "a.exe", size: 100 }])).toContain("a.exe");
    expect(erroAnexos([{ name: "a.pdf", size: 6e6 }, { name: "b.pdf", size: 6e6 }])).toContain("10 MB");
    expect(erroAnexos(Array.from({ length: 6 }, (_, i) => ({ name: `${i}.pdf`, size: 1 })))).toContain("no máximo 5");
  });

  it("confere os primeiros bytes", () => {
    expect(anexoConfere(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), "x.PDF")).toBe(true);
    expect(anexoConfere(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), "x.pdf")).toBe(false);
  });

  it("caminho só dentro da empresa e do lote", () => {
    const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
    const c = caminhoAnexo("t1", "lote-1", "pdf", id);
    expect(caminhoAnexoValido(c, "t1", "lote-1")).toBe(true);
    expect(caminhoAnexoValido(c, "t2", "lote-1")).toBe(false);
    expect(caminhoAnexoValido(`t1/lote-1/../x/${id}.pdf`, "t1", "lote-1")).toBe(false);
  });
});

describe("corpo do e-mail", () => {
  it("escapa HTML, separa parágrafos e cria links", () => {
    expect(mensagemHtml("Oi <b>\nlinha 2\n\nVeja https://sacra.com.br/x.")).toBe(
      '<p style="margin:0 0 14px;">Oi &lt;b&gt;<br/>linha 2</p><p style="margin:0 0 14px;">Veja <a href="https://sacra.com.br/x" style="color:#731515;">https://sacra.com.br/x</a>.</p>'
    );
  });
});

describe("mensagens formatadas versionadas", () => {
  it("renderiza título, estilos e listas, com texto alternativo sem marcadores de formatação", () => {
    const src = mensagemFormatada("## Aviso\n\n**Importante** e *atenção* __prazo__\n\n- Item 1\n- Item 2\n\n1. Primeiro\n2. Segundo");
    const html = mensagemHtml(src);
    expect(html).toContain("<strong>Importante</strong>");
    expect(html).toContain("<em>atenção</em>");
    expect(html).toContain("<u>prazo</u>");
    expect(html).toContain("<h3 ");
    expect(html).toContain("<ul ");
    expect(html).toContain("<ol ");
    expect(textoSimplesComunicado(src)).toBe("Aviso\n\nImportante e atenção prazo\n\n• Item 1\n• Item 2\n\n1. Primeiro\n2. Segundo");
  });
  it("desarma HTML e preserva mensagens legadas", () => {
    const html = mensagemHtml(mensagemFormatada("**<img src=x onerror=alert(1)>** https://example.com/?x=1&y=2"));
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<img");
    expect(html).toContain('href="https://example.com/?x=1&amp;y=2"');
    expect(mensagemHtml("**aviso**")).toContain("**aviso**");
    expect(textoSimplesComunicado("**aviso**")).toBe("**aviso**");
    expect(erroComunicado({assunto:"A",mensagem:mensagemFormatada("  "),quantidade:1})).toBe("Escreva a mensagem.");
  });
});
