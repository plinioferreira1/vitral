import { describe, expect, it } from "vitest";
import { contarPorStatus, filtrarDocumentos } from "./documentos-lista";

const docs = [
  { id: "1", titulo: "SQS 308 Bloco C", pessoa: "José Araújo", detalhe: "Ana", status: "pendente" },
  { id: "2", titulo: "Águas Claras Rua 12", pessoa: "Maria", detalhe: "Bia", status: "assinado" },
  { id: "3", titulo: "Lago Sul", pessoa: "Pedro", detalhe: "Ana", status: "cancelado" },
];

describe("lista de documentos com assinatura", () => {
  it("pesquisa sem acento em imóvel, pessoa e detalhe, exigindo todas as palavras", () => {
    expect(filtrarDocumentos(docs, "jose 308", "todos").map((d) => d.id)).toEqual(["1"]);
    expect(filtrarDocumentos(docs, "aguas", "todos").map((d) => d.id)).toEqual(["2"]);
    expect(filtrarDocumentos(docs, "ana", "todos").map((d) => d.id)).toEqual(["1", "3"]);
    expect(filtrarDocumentos(docs, "", "todos")).toHaveLength(3);
  });
  it("filtra pela situação e combina com a pesquisa", () => {
    expect(filtrarDocumentos(docs, "", "assinado").map((d) => d.id)).toEqual(["2"]);
    expect(filtrarDocumentos(docs, "ana", "pendente").map((d) => d.id)).toEqual(["1"]);
  });
  it("conta por situação", () => {
    expect(contarPorStatus(docs)).toEqual({ todos: 3, pendente: 1, assinado: 1, cancelado: 1 });
  });
});
