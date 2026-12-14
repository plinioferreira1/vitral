import { describe, expect, it } from "vitest";
import { etapaAtualRescisao, type EtapaRescisaoV08 } from "./locacao-fluxos-v08";

const etapa = (ordem: number, status = "pendente"): EtapaRescisaoV08 => ({ id: String(ordem), nome: "Etapa " + ordem, ordem, status, data_prevista: null });
describe("agrupamento de rescisões existentes", () => {
  it("usa a primeira etapa não concluída, ordenada, sem alterar o registro", () => {
    const etapas = [etapa(9), etapa(4), etapa(1, "concluida")];
    expect(etapaAtualRescisao(etapas)).toMatchObject({ coluna: "vistoria", concluidas: 1, total: 3, pendente: { ordem: 4 } });
    expect(etapas[0].ordem).toBe(9);
  });
  it("preserva o reanúncio paralelo sem antecipar o encerramento", () => {
    expect(etapaAtualRescisao([etapa(8), etapa(9, "concluida")]).coluna).toBe("debito");
    expect(etapaAtualRescisao([etapa(8, "concluida"), etapa(9)]).coluna).toBe("encerramento");
  });
  it("não presume conclusão ou etapa se não houver pendentes conhecidos", () => {
    expect(etapaAtualRescisao([])).toMatchObject({ coluna: "conferir", pendente: null, total: 0 });
    expect(etapaAtualRescisao([etapa(1, "concluida")])).toMatchObject({ coluna: "conferir", pendente: null });
  });
});
