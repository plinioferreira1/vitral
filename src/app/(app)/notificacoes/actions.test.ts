import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  usuario: vi.fn(),
  aviso: vi.fn(),
  revalidar: vi.fn(),
  etapas: vi.fn(),
  upsert: vi.fn(),
  atualizar: vi.fn(),
  filtro: vi.fn(),
  cliente: vi.fn(),
  admin: vi.fn(),
}));

vi.mock("@/lib/usuario-atual", () => ({ getUsuarioAtual: m.usuario }));
vi.mock("@/lib/aviso", () => ({
  avisar: m.aviso,
  checar: async (op: PromiseLike<{ error: unknown }>, acao: string) => {
    try {
      if (!(await op).error) return true;
    } catch { /* simula o tratamento real de falha de rede */ }
    await m.aviso("erro", "Não foi possível " + acao);
    return false;
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidar }));
vi.mock("@/lib/data-br", () => ({ hojeISO: () => "2026-12-13" }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ from: m.cliente }) }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ from: m.admin }) }));
import { limparTodasNotificacoes } from "./actions";

const etapa = { id: "etapa-1", data_prevista: "2026-12-13" };
const ok = { error: null };

function consultaAtualizacao(tabela: string) {
  return {
    update: (dados: unknown) => ({
      eq: (coluna: string, valor: string) => {
        m.filtro(tabela, coluna, valor);
        return { is: (campo: string, valorNulo: null) => m.atualizar(tabela, dados, campo, valorNulo) };
      },
    }),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.usuario.mockResolvedValue({ user: { id: "autor" }, usuario: { ativo: true } });
  m.etapas.mockResolvedValue({ data: [etapa], error: null });
  m.upsert.mockImplementation(async (_linhas: unknown, opcoes: { ignoreDuplicates?: boolean }) =>
    opcoes.ignoreDuplicates ? ok : { error: { message: "UPDATE bloqueado pelo RLS", code: "42501" } },
  );
  m.atualizar.mockResolvedValue(ok);
  m.cliente.mockImplementation((tabela: string) => {
    if (tabela === "etapas") return {
      select: () => ({ in: () => ({ lte: () => ({ not: m.etapas }) }) }),
    };
    if (tabela === "notificacoes_dispensadas") return { upsert: m.upsert };
    return consultaAtualizacao(tabela);
  });
  m.admin.mockImplementation(consultaAtualizacao);
});

describe("Limpar todas as notificações", () => {
  it("não tenta atualizar dispensas existentes e pode repetir sem erro", async () => {
    await expect(limparTodasNotificacoes()).resolves.toBeUndefined();
    await expect(limparTodasNotificacoes()).resolves.toBeUndefined();
    expect(m.upsert).toHaveBeenCalledTimes(2);
    expect(m.upsert).toHaveBeenCalledWith(
      [{ usuario_id: "autor", etapa_id: etapa.id, data_prevista: etapa.data_prevista }],
      { onConflict: "usuario_id,etapa_id,data_prevista", ignoreDuplicates: true },
    );
    expect(m.aviso).toHaveBeenCalledWith("sucesso", "Notificações limpas.");
    expect(m.aviso).not.toHaveBeenCalledWith("erro", expect.any(String));
    expect(m.revalidar).toHaveBeenCalledWith("/", "layout");
    expect(m.filtro).toHaveBeenCalledWith("demandas_notificacoes", "destinatario_id", "autor");
    expect(m.filtro).toHaveBeenCalledWith("vendas_lembretes", "usuario_id", "autor");
    expect(m.filtro).toHaveBeenCalledWith("ferias_notificacoes", "usuario_id", "autor");
    expect(m.admin).not.toHaveBeenCalledWith("notificacoes_dispensadas");
    expect(m.admin).not.toHaveBeenCalledWith("etapas");
  });

  it("avisa e não quebra a tela se a dispensa falhar", async () => {
    m.upsert.mockResolvedValueOnce({ error: { message: "falha de gravação" } });
    await expect(limparTodasNotificacoes()).resolves.toBeUndefined();
    expect(m.aviso).toHaveBeenCalledWith("erro", expect.any(String));
    expect(m.aviso).not.toHaveBeenCalledWith("sucesso", expect.any(String));
    expect(m.atualizar).not.toHaveBeenCalled();
    expect(m.revalidar).toHaveBeenCalledWith("/", "layout");
  });

  it("informa falha parcial e não acusa sucesso se outra categoria falhar", async () => {
    m.atualizar.mockResolvedValueOnce({ error: { message: "falha de rede" } });
    await expect(limparTodasNotificacoes()).resolves.toBeUndefined();
    expect(m.atualizar).toHaveBeenCalledTimes(3);
    expect(m.aviso).toHaveBeenLastCalledWith("erro", expect.stringContaining("Alguns avisos"));
    expect(m.revalidar).toHaveBeenCalledWith("/", "layout");
  });

  it("não escreve se a busca de etapas falhar", async () => {
    m.etapas.mockResolvedValueOnce({ data: null, error: { message: "falha" } });
    await expect(limparTodasNotificacoes()).resolves.toBeUndefined();
    expect(m.upsert).not.toHaveBeenCalled();
    expect(m.atualizar).not.toHaveBeenCalled();
    expect(m.aviso).toHaveBeenCalledWith("erro", expect.any(String));
  });

  it("limpa os demais avisos mesmo sem etapas", async () => {
    m.etapas.mockResolvedValueOnce({ data: [], error: null });
    await limparTodasNotificacoes();
    expect(m.upsert).not.toHaveBeenCalled();
    expect(m.atualizar).toHaveBeenCalledTimes(3);
  });

  it("não altera registros para uma conta desativada", async () => {
    m.usuario.mockResolvedValueOnce({ user: { id: "autor" }, usuario: { ativo: false } });
    await limparTodasNotificacoes();
    expect(m.cliente).not.toHaveBeenCalled();
    expect(m.admin).not.toHaveBeenCalled();
  });
});
