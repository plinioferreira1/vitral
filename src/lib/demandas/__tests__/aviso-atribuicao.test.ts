import { describe, expect, it } from "vitest";
import { demandaAindaPrecisaAviso } from "../aviso-atribuicao";

describe("aviso de atribuição", () => {
  it("não notifica demandas já concluídas", () => {
    expect(demandaAindaPrecisaAviso("concluida")).toBe(false);
  });

  it.each(["pendente", "em_andamento", "aguardando", "bloqueada"])(
    "preserva avisos de tarefas %s",
    (status) => expect(demandaAindaPrecisaAviso(status)).toBe(true),
  );
});
