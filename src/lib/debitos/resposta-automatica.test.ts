import { describe, expect, it } from "vitest";
import { codigoUnidadeResposta, lerConfirmacaoCondominio } from "./resposta-automatica";

describe("confirmação estruturada de condomínio", () => {
  const codigo = codigoUnidadeResposta("token", "unidade");
  const registro = codigo + " | 12/2026 | SEM DÉBITOS";
  it("aceita apenas unidade identificada da competência informada", () => {
    expect(lerConfirmacaoCondominio("<div>" + registro + "</div>", "2026-12-01")).toEqual([codigo]);
    expect(lerConfirmacaoCondominio(registro, "2026-11-01")).toEqual([]);
    expect(codigoUnidadeResposta("outro", "unidade")).not.toBe(codigo);
  });
  it.each(["OK", "Com débitos", registro+"\nHá parcelas anteriores", "<blockquote>"+registro+"</blockquote>", registro+"\n"+registro])(
    "mantém resposta ambígua ou repetida para revisão: %s", resposta => {
      expect(lerConfirmacaoCondominio(resposta, "2026-12-01")).toEqual([]);
    },
  );
});
