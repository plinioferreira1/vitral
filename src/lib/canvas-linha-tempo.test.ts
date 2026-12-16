import { expect, it } from "vitest";
import { quebrarTexto } from "./canvas-linha-tempo";

it("quebra nomes e códigos extensos sem perder caracteres", () => {
  expect(quebrarTexto("  Rua   A  1234567890 ", s => s.length <= 6))
    .toEqual(["Rua A", "123456", "7890"]);
  expect(quebrarTexto("", () => true)).toEqual([]);
});
