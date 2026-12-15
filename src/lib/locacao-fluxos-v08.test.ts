import { describe, expect, it } from "vitest";
import { etapaAtualRescisao, planejarMovimentoRescisao, type EtapaRescisaoV08 } from "./locacao-fluxos-v08";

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

describe("movimento confirmado no quadro de rescisões", () => {
  const todas = (ate=0) => Array.from({length:9},(_,i)=>etapa(i+1,i<ate?"concluida":"pendente"));
  it("avança somente as etapas anteriores ao destino, sem tocar no reanúncio", () => {
    const e=todas();
    const plano=planejarMovimentoRescisao(e,"vistoria");
    expect(plano?.alterar.map(x=>x.ordem)).toEqual([1,2,3]);
    expect(plano?.status).toBe("concluida");
    expect(e[0].status).toBe("pendente");
    expect(planejarMovimentoRescisao(e,"encerramento")?.alterar.map(x=>x.ordem)).toEqual([1,2,3,4,5,6,7,8]);
  });
  it("reabre apenas a primeira etapa do grupo sem apagar etapas posteriores",()=>{
    const plano=planejarMovimentoRescisao(todas(8),"vistoria");
    expect(plano?.status).toBe("pendente");
    expect(plano?.alterar.map(x=>x.ordem)).toEqual([4]);
  });
  it("não encerra contratos, nem move cadastros incompletos ou já concluídos",()=>{
    expect(planejarMovimentoRescisao(todas(),"aviso")).toBeNull();
    expect(planejarMovimentoRescisao(todas(),"conferir")).toBeNull();
    expect(planejarMovimentoRescisao(todas(9),"aviso")).toBeNull();
    expect(planejarMovimentoRescisao(todas().slice(1),"vistoria")).toBeNull();
    const paralelo=todas();paralelo[8].status="concluida";
    expect(planejarMovimentoRescisao(paralelo,"encerramento")).toBeNull();
  });
});
