import { expect, it } from "vitest";
import { layoutEmailSacra } from "./email-layout-sacra";

it("separa a marca interna da comunicação com clientes e escapa o título", () => {
  const externo = layoutEmailSacra("Locação", "A < B", "<p>Olá</p>", "", 640, true);
  expect(externo).toContain("A &lt; B");
  expect(externo).toContain("<p>Olá</p>");
  expect(externo).not.toContain(">VITRAL<");
  expect(externo).toContain("Sacra Netimóveis · Brasília/DF");
  expect(layoutEmailSacra("Vendas", "Lembretes", "")).toContain(">VITRAL<");
});
