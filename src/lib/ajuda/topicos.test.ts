import { describe, expect, it } from "vitest";
import { GUIAS_FIXOS } from "./guias";
import { assuntoDe, assuntosComTopicos, buscarTopicos, normalizar, slugTopico, tutorialParaTopico, type Topico } from "./topicos";

const tutorial = {
  id: "abcdef12-3456",
  categoria: "Locação",
  tipo: "video",
  titulo: "Como subir contratos na CredSign",
  descricao: "Envio para assinatura eletrônica",
  conteudo: null,
  link: "https://youtu.be/xyz",
};

describe("central de ajuda", () => {
  it("normaliza acentos e maiúsculas", () => {
    expect(normalizar("Locação ÁGUA")).toBe("locacao agua");
    expect(slugTopico("Glossário: tipos de propriedade")).toBe("glossario-tipos-de-propriedade");
  });

  it("encaixa a categoria digitada num assunto fixo", () => {
    expect(assuntoDe("locacao")).toBe("Locação");
    expect(assuntoDe(" Primeiros passos ")).toBe("Primeiros passos");
    expect(assuntoDe("Marketing")).toBe("Outros");
  });

  it("converte tutorial do banco em tópico com link próprio", () => {
    const t = tutorialParaTopico(tutorial);
    expect(t).toMatchObject({ assunto: "Locação", tipo: "video", slug: "como-subir-contratos-na-credsign-abcdef" });
    expect(tutorialParaTopico({ ...tutorial, tipo: "texto", conteudo: "Passo 1", link: "/guias/x.html" }).corpo).toEqual({
      tipo: "texto",
      texto: "Passo 1",
      link: "/guias/x.html",
    });
  });

  it("busca sem acento, com todas as palavras, título primeiro", () => {
    const todos: Topico[] = [...GUIAS_FIXOS, tutorialParaTopico(tutorial)];
    expect(buscarTopicos(todos, "credsign", null).map((t) => t.titulo)).toEqual([tutorial.titulo]);
    expect(buscarTopicos(todos, "CAPTACAO", null)[0].titulo).toBe("Passo a passo de captação");
    // "habite-se" aparece no glossário e nos roteiros do SAN, nunca no título
    expect(buscarTopicos(todos, "habite", null).map((t) => t.slug)).toContain("glossario-tipos-de-propriedade");
    expect(buscarTopicos(todos, "vaga garagem", null)[0].slug).toBe("informacoes-internas-san-vaga-garagem");
    expect(buscarTopicos(todos, "captação inexistente", null)).toEqual([]);
  });

  it("filtra por assunto e lista só assuntos com conteúdo", () => {
    expect(buscarTopicos(GUIAS_FIXOS, "", "Captação")).toHaveLength(2);
    expect(assuntosComTopicos(GUIAS_FIXOS)).toEqual(["Primeiros passos", "Vendas", "Captação", "Locação", "Modelos e documentos", "Links úteis"]);
  });

  it("modelos de copiar e colar vêm sem dados de clientes", () => {
    const san = GUIAS_FIXOS.filter((t) => t.slug.startsWith("informacoes-internas-san-"));
    expect(san).toHaveLength(4);
    const anuncios = GUIAS_FIXOS.filter((t) => t.slug.startsWith("texto-de-anuncio-"));
    expect(anuncios).toHaveLength(2);
    for (const t of [...san, ...anuncios]) {
      expect(t.corpo.tipo).toBe("mensagem");
      if (t.corpo.tipo === "mensagem") expect(t.corpo.texto).not.toMatch(/\(\s*x\s*\)|R\$\s*\d|\d+\s*m2|Águas Claras/i);
    }
  });

  it("guias fixos têm links próprios únicos", () => {
    const slugs = GUIAS_FIXOS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("organização da central", () => {
  const t = (titulo: string, assunto: Topico["assunto"], slug = titulo): Topico => ({
    slug, assunto, tipo: "guia", titulo, descricao: null, corpo: { tipo: "texto", texto: "", link: null },
  });
  it("remove repetidos pelo título, mantendo o primeiro", async () => {
    const { semDuplicados } = await import("./topicos");
    const lista = [t("Passo a passo de captação", "Captação", "fixo"), t("PASSO A PASSO DE CAPTACAO!", "Vendas", "banco"), t("Outro", "Vendas")];
    expect(semDuplicados(lista).map((x) => x.slug)).toEqual(["fixo", "Outro"]);
  });
  it("aponta tutoriais repetidos para a gestão", async () => {
    const { titulosRepetidos } = await import("./topicos");
    const m = titulosRepetidos(
      [{ id: "1", titulo: "Passo a passo de captação" }, { id: "2", titulo: "Novo" }, { id: "3", titulo: "novo" }],
      GUIAS_FIXOS,
    );
    expect([...m.keys()]).toEqual(["1", "3"]);
  });
  it("conta e agrupa por assunto na ordem fixa", async () => {
    const { contarPorAssunto, agruparPorAssunto } = await import("./topicos");
    const lista = [t("a", "Outros"), t("b", "Vendas"), t("c", "Primeiros passos"), t("d", "Vendas")];
    expect(contarPorAssunto(lista).get("Vendas")).toBe(2);
    expect(agruparPorAssunto(lista).map((g) => g.assunto)).toEqual(["Primeiros passos", "Vendas", "Outros"]);
  });
  it("guias fixos não repetem slug nem título", async () => {
    const { semDuplicados } = await import("./topicos");
    expect(new Set(GUIAS_FIXOS.map((g) => g.slug)).size).toBe(GUIAS_FIXOS.length);
    expect(semDuplicados(GUIAS_FIXOS)).toHaveLength(GUIAS_FIXOS.length);
  });
});
