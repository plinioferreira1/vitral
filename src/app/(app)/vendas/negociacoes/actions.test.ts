import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  sessao: vi.fn(),
  permissoes: vi.fn(),
  admin: vi.fn(),
  rpc: vi.fn(),
  aviso: vi.fn(),
  revalidar: vi.fn(),
  after: vi.fn(),
  linha: vi.fn(),
}));
vi.mock("@/lib/usuario-atual", () => ({ exigirUsuario: m.sessao }));
vi.mock("@/lib/permissoes", () => ({ getPermissoesUsuario: m.permissoes }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    const consulta = {
      select: () => consulta,
      eq: () => consulta,
      maybeSingle: () => m.linha(),
    };
    return { from: () => consulta };
  },
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: m.admin }));
vi.mock("@/lib/aviso", () => ({
  avisar: m.aviso,
  checar: async (op: Promise<{ error: unknown }>) => !(await op).error,
}));
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Error(`redirect:${destino}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidar }));
vi.mock("next/server", () => ({ after: m.after }));
vi.mock("@/lib/google-agenda", () => ({ reconciliarAgendaProcesso: vi.fn() }));
import {
  encerrarNegociacao,
  registrarAcompanhamento,
  salvarNegociacao,
} from "./actions";
const id = "10000000-0000-4000-8000-000000000001";
const responsavel = "10000000-0000-4000-8000-000000000002";
function formulario(dados: Record<string, string> = {}) {
  const f = new FormData();
  for (const [k, v] of Object.entries({
    id,
    cliente_nome: "Cliente",
    imovel_endereco: "Imóvel",
    valor: "123.45",
    responsavel_id: responsavel,
    data_abertura: "2026-01-01",
    ...dados,
  }))
    f.set(k, v);
  return f;
}
beforeEach(() => {
  vi.clearAllMocks();
  m.sessao.mockResolvedValue({
    userId: "autor-da-sessao",
    tenantId: "empresa-da-sessao",
    nivel: "diretor",
  });
  m.permissoes.mockResolvedValue({ temVenda: true });
  m.admin.mockReturnValue({ rpc: m.rpc });
  m.rpc.mockResolvedValue({ data: id, error: null });
});
describe("gravação de negociações", () => {
  it("não chama a chave administrativa sem sessão ou com auxiliar", async () => {
    m.sessao.mockResolvedValueOnce(null);
    await salvarNegociacao(formulario());
    expect(m.admin).not.toHaveBeenCalled();
    m.sessao.mockResolvedValueOnce({
      userId: "auxiliar",
      tenantId: "empresa",
      nivel: "auxiliar",
    });
    await encerrarNegociacao(
      formulario({ situacao: "perdida", motivo: "Desistência" }),
    );
    expect(m.admin).not.toHaveBeenCalled();
  });
  it("supervisor sem Vendas não encerra", async () => {
    m.sessao.mockResolvedValueOnce({
      userId: "supervisor",
      tenantId: "empresa",
      nivel: "supervisor",
    });
    m.permissoes.mockResolvedValueOnce({ temVenda: false });
    await encerrarNegociacao(formulario({ situacao: "perdida" }));
    expect(m.admin).not.toHaveBeenCalled();
  });
  it("ignora autor e empresa injetados no formulário e revalida os painéis", async () => {
    await expect(
      salvarNegociacao(formulario({ tenant_id: "outra", usuario_id: "outro" })),
    ).rejects.toThrow(`redirect:/vendas/negociacoes/${id}`);
    expect(m.rpc).toHaveBeenCalledWith(
      "vendas_negociacao_salvar",
      expect.objectContaining({
        p_tenant_id: "empresa-da-sessao",
        p_usuario_id: "autor-da-sessao",
        p_dados: expect.objectContaining({ valor: 123.45 }),
      }),
    );
    expect(m.revalidar).toHaveBeenCalledWith("/");
    expect(m.revalidar).toHaveBeenCalledWith("/painel-sacra");
  });
  it("não grava valor inválido ou identificação inválida", async () => {
    await salvarNegociacao(formulario({ valor: "NaN" }));
    await salvarNegociacao(formulario({ id: "invalido" }));
    expect(m.rpc).not.toHaveBeenCalled();
  });
  it("falha do banco não informa sucesso nem cria fluxo de agenda", async () => {
    m.rpc.mockResolvedValueOnce({ data: null, error: { message: "Falha" } });
    await encerrarNegociacao(
      formulario({ situacao: "convertida", modelo_id: id }),
    );
    expect(m.revalidar).not.toHaveBeenCalled();
    expect(m.after).not.toHaveBeenCalled();
    expect(m.aviso).not.toHaveBeenCalledWith("sucesso", expect.any(String));
  });
  it("recusa situação adulterada e conversão sem modelo", async () => {
    await encerrarNegociacao(formulario({ situacao: "ativo" }));
    await encerrarNegociacao(formulario({ situacao: "convertida" }));
    expect(m.rpc).not.toHaveBeenCalled();
  });
  it("abre o processo convertido e mantém perda no detalhe da negociação", async () => {
    await expect(
      encerrarNegociacao(formulario({ situacao: "convertida", modelo_id: id })),
    ).rejects.toThrow(`redirect:/processos/${id}`);
    expect(m.after).toHaveBeenCalledTimes(1);
    m.rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(
      encerrarNegociacao(
        formulario({ situacao: "perdida", motivo: "Comprador desistiu", motivo_detalhe: "mudou de cidade" }),
      ),
    ).rejects.toThrow(`redirect:/vendas/negociacoes/${id}`);
    expect(m.rpc).toHaveBeenLastCalledWith(
      "vendas_negociacao_encerrar",
      expect.objectContaining({
        p_situacao: "perdida",
        p_motivo: "Comprador desistiu — mudou de cidade",
      }),
    );
  });
});

describe("acompanhamento rápido", () => {
  const atual = {
    id,
    tenant_id: "empresa-da-sessao",
    situacao: "em_andamento",
    cliente_nome: "Cliente",
    telefone: "",
    vendedor_nome: "Vendedor",
    codigo_san: "",
    imovel_endereco: "Imóvel",
    corretor_id: null,
    responsavel_id: responsavel,
    valor: 500000,
    data_abertura: "2026-01-01",
    previsao_fechamento: null,
    proxima_acao: "Ligar",
    data_acompanhamento: "2026-01-10",
    observacoes: "Obs",
    atualizado_em: "2026-01-02T00:00:00Z",
  };
  const form = (dados: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ id, versao: atual.atualizado_em, ...dados }))
      f.set(k, v);
    return f;
  };
  beforeEach(() => {
    m.linha.mockResolvedValue({ data: atual, error: null });
  });
  it("mantém todos os dados e muda só a próxima ação e a data, com a versão lida", async () => {
    await registrarAcompanhamento(
      form({ proxima_acao: "Enviar contraproposta", data_acompanhamento: "2026-02-01" }),
    );
    expect(m.rpc).toHaveBeenCalledWith("vendas_negociacao_salvar", {
      p_id: id,
      p_tenant_id: "empresa-da-sessao",
      p_usuario_id: "autor-da-sessao",
      p_versao: atual.atualizado_em,
      p_dados: expect.objectContaining({
        cliente_nome: "Cliente",
        vendedor_nome: "Vendedor",
        valor: 500000,
        corretor_id: "",
        previsao_fechamento: "",
        observacoes: "Obs",
        proxima_acao: "Enviar contraproposta",
        data_acompanhamento: "2026-02-01",
      }),
    });
    expect(m.revalidar).toHaveBeenCalledWith("/vendas/negociacoes");
  });
  it("adiar por dias preserva a próxima ação e calcula a data a partir de hoje", async () => {
    await registrarAcompanhamento(form({ dias: "3" }));
    const dados = m.rpc.mock.calls[0][1].p_dados;
    expect(dados.proxima_acao).toBe("Ligar");
    expect(dados.data_acompanhamento).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dados.data_acompanhamento > atual.data_acompanhamento).toBe(true);
  });
  it("recusa sem versão, com dias inválidos, encerrada ou sem permissão", async () => {
    await registrarAcompanhamento(form({ versao: "", dias: "1" }));
    await registrarAcompanhamento(form({ dias: "-2" }));
    await registrarAcompanhamento(form({ data_acompanhamento: "amanhã" }));
    m.linha.mockResolvedValueOnce({ data: { ...atual, situacao: "perdida" }, error: null });
    await registrarAcompanhamento(form({ dias: "1" }));
    m.sessao.mockResolvedValueOnce({ userId: "x", tenantId: "y", nivel: "auxiliar" });
    await registrarAcompanhamento(form({ dias: "1" }));
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.aviso).toHaveBeenCalledTimes(5);
  });
});

describe("fluxo de pagamento", () => {
  it("envia o fluxo validado à função do banco", async () => {
    await expect(
      salvarNegociacao(formulario({ fluxo_pagamento: JSON.stringify([{ tipo: "entrada", valor_centavos: 12345 }, { tipo: "fgts", valor_centavos: 0 }]) })),
    ).rejects.toThrow(`redirect:/vendas/negociacoes/${id}`);
    expect(m.rpc.mock.calls[0][1].p_dados.fluxo_pagamento).toEqual([
      { tipo: "entrada", valor_centavos: 12345, data: null, banco: "", observacao: "" },
    ]);
  });
  it("sem o campo no formulário, não envia a chave (o banco mantém o fluxo gravado)", async () => {
    await expect(salvarNegociacao(formulario())).rejects.toThrow("redirect:");
    expect("fluxo_pagamento" in m.rpc.mock.calls[0][1].p_dados).toBe(false);
  });
  it("fluxo inválido avisa e não grava", async () => {
    await salvarNegociacao(formulario({ fluxo_pagamento: '[{"tipo":"bitcoin","valor_centavos":1}]' }));
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.aviso).toHaveBeenCalledWith("erro", expect.stringContaining("forma de pagamento"));
  });
});
