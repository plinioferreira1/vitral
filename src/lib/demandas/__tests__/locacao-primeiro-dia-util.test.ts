import { afterEach, describe, expect, it, vi } from "vitest";
import { createAdminClient } from "@/lib/supabase/admin";
import { gerarDemandasRecorrentes } from "../recorrencias";

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("geração de demanda vinculada à Locação", () => {
  it("corrige o ponteiro antigo e cria a demanda apenas no primeiro dia útil", async () => {
    vi.useFakeTimers();
    let proximaData = "2027-01-01";
    const regra = { id: "tarefa", nome: "Reajustes e renovações", tipo_regra: "primeiro_dia_util", dia_fixo: null, periodicidade: "mensal" };
    const rotina = { id: "rotina", tenant_id: "tenant", periodicidade: "locacao" };
    const insert = vi.fn().mockResolvedValue({ error: null });
    const paraStatus = vi.fn().mockReturnValue({
      maybeSingle: async () => ({ data: null, error: null }),
    });
    const from = vi.fn((tabela: string) => {
      switch (tabela) {
        case "demandas_recorrencias":
          return {
            select: () => ({
              eq: () => ({
                lte: (_campo: string, hoje: string) => ({
                  order: () => ({
                    limit: async () => ({ data: proximaData <= hoje ? [{ ...rotina, proxima_data: proximaData }] : [], error: null }),
                  }),
                }),
              }),
            }),
            update: ({ proxima_data }: { proxima_data: string }) => ({
              eq: () => ({ eq: () => ({ eq: async () => {
                proximaData = proxima_data;
                return { error: null };
              } }) }),
            }),
          };
        case "tarefas_mensais":
          return { select: () => ({ eq: () => ({ eq: () => ({
            maybeSingle: async () => ({ data: regra, error: null }),
          }) }) }) };
        case "tarefas_mensais_status":
          return { select: () => ({ eq: () => ({ eq: paraStatus }) }) };
        case "demandas":
          return { insert };
        default:
          throw new Error(`Tabela inesperada: ${tabela}`);
      }
    });
    vi.mocked(createAdminClient).mockReturnValue({ from } as unknown as ReturnType<typeof createAdminClient>);

    vi.setSystemTime(new Date("2027-01-01T09:00:00Z"));
    expect(await gerarDemandasRecorrentes()).toEqual({ geradas: 0, falhas: 0 });
    expect(proximaData).toBe("2027-01-04");
    expect(insert).not.toHaveBeenCalled();

    vi.setSystemTime(new Date("2027-01-04T09:00:00Z"));
    expect(await gerarDemandasRecorrentes()).toEqual({ geradas: 1, falhas: 0 });
    expect(paraStatus).toHaveBeenCalledWith("competencia", "2027-01-01");
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      prazo: "2027-01-04", recorrencia_data: "2027-01-04", recorrencia_id: rotina.id,
    }));
    expect(proximaData).toBe("2027-02-01");
    expect(await gerarDemandasRecorrentes()).toEqual({ geradas: 0, falhas: 0 });
    expect(insert).toHaveBeenCalledTimes(1);
  });
});
