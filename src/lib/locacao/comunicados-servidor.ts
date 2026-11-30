import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { layoutEmailSacra } from "@/lib/email-layout-sacra";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import {
  anexoConfere,
  BUCKET_COMUNICADOS,
  caminhoAnexoValido,
  erroAnexos,
  formatoAnexo,
  mensagemHtml,
  nomeAnexoSeguro,
  type ContratoComunicado,
  type PessoaContrato,
} from "./comunicados";

/** Caixa da Locação: respostas dos clientes caem nela (consultada em "E-mails da Locação"). */
export const RESPONDER_PARA_LOCACAO = "locacao@sacraimoveis.com.br";
export const REMETENTE_LOCACAO = "Sacra Imóveis — Locação";

/** Só gestão ativa (diretor/gerente) usa comunicados em massa. */
export async function contextoGestao() {
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.tenant_id || !usuario.ativo) return null;
  if (!["diretor", "gerente"].includes(usuario.nivel_acesso)) return null;
  return { userId: user.id, tenantId: usuario.tenant_id, email: user.email ?? null, nome: usuario.nome };
}

type Banco = SupabaseClient<Database>;

/** Contratos ativos com locador, locatário titular e locatários adicionais (que têm cadastro de cliente). */
export async function carregarContratosComunicado(db: Banco, tenantId: string): Promise<ContratoComunicado[]> {
  const { data } = await db
    .from("contratos_locacao")
    .select("id, numero, condominio_nome, locatarios_adicionais, imoveis ( endereco ), locador:clientes!contratos_locacao_locador_id_fkey ( id, nome, email ), locatario:clientes!contratos_locacao_locatario_id_fkey ( id, nome, email )")
    .eq("tenant_id", tenantId)
    .eq("ativo", true)
    .order("numero");
  const linhas = data ?? [];

  const idsAdicionais = new Set<string>();
  const adicionaisDe = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.map((p) => (p && typeof p === "object" && !Array.isArray(p) && typeof (p as { cliente_id?: unknown }).cliente_id === "string" ? (p as { cliente_id: string }).cliente_id : "")).filter(Boolean)
      : [];
  for (const c of linhas) for (const id of adicionaisDe(c.locatarios_adicionais)) idsAdicionais.add(id);
  const clientesAdicionais = new Map<string, PessoaContrato>();
  if (idsAdicionais.size) {
    const { data: cs } = await db.from("clientes").select("id, nome, email").eq("tenant_id", tenantId).in("id", [...idsAdicionais]);
    for (const c of cs ?? []) clientesAdicionais.set(c.id, { cliente_id: c.id, nome: c.nome, email: c.email });
  }

  const pessoa = (p: unknown): PessoaContrato | null => {
    const x = p as { id: string; nome: string; email: string | null } | null;
    return x?.id ? { cliente_id: x.id, nome: x.nome ?? "", email: x.email } : null;
  };

  return linhas.map((c) => {
    const titular = pessoa(c.locatario);
    const adicionais = adicionaisDe(c.locatarios_adicionais).map((id) => clientesAdicionais.get(id)).filter((p): p is PessoaContrato => !!p);
    return {
      id: c.id,
      numero: c.numero,
      endereco: (c.imoveis as { endereco: string | null } | null)?.endereco ?? "",
      condominio: (c.condominio_nome ?? "").trim(),
      locador: pessoa(c.locador),
      locatarios: [...(titular ? [titular] : []), ...adicionais.filter((a) => a.cliente_id !== titular?.cliente_id)],
    };
  });
}

export type AnexoComunicado = { caminho: string; nome: string; mime: string; tamanho: number };

/**
 * Confere os anexos já enviados ao bucket: caminho da empresa/lote,
 * formato, primeiros bytes e tamanho total. Arquivo que não confere é apagado.
 */
export async function conferirAnexos(tenantId: string, lote: string, pedidos: unknown): Promise<{ ok: true; anexos: AnexoComunicado[] } | { ok: false; erro: string }> {
  const lista = Array.isArray(pedidos) ? pedidos : [];
  const itens = lista.map((a) => ({ caminho: String((a as { caminho?: unknown })?.caminho ?? ""), nome: nomeAnexoSeguro(String((a as { nome?: unknown })?.nome ?? "")) }));
  if (!itens.length) return { ok: true, anexos: [] };
  if (itens.some((a) => !caminhoAnexoValido(a.caminho, tenantId, lote) || !formatoAnexo(a.nome))) return { ok: false, erro: "Anexo inválido. Anexe de novo." };
  const bucket = createAdminClient().storage.from(BUCKET_COMUNICADOS);
  const anexos: AnexoComunicado[] = [];
  for (const a of itens) {
    const { data, error } = await bucket.download(a.caminho);
    if (error || !data) return { ok: false, erro: `O arquivo "${a.nome}" não chegou ao servidor. Anexe de novo.` };
    const bytes = new Uint8Array(await data.slice(0, 8).arrayBuffer());
    if (!anexoConfere(bytes, a.nome)) {
      await bucket.remove([a.caminho]);
      return { ok: false, erro: `O arquivo "${a.nome}" não é do formato indicado no nome.` };
    }
    anexos.push({ caminho: a.caminho, nome: a.nome, mime: formatoAnexo(a.nome)!.mime, tamanho: data.size });
  }
  const erro = erroAnexos(anexos.map((a) => ({ name: a.nome, size: a.tamanho })));
  return erro ? { ok: false, erro } : { ok: true, anexos };
}

/** Baixa os anexos para mandar junto do e-mail. */
export async function baixarAnexos(anexos: AnexoComunicado[]): Promise<{ nome: string; conteudo: Buffer; mime: string }[]> {
  const bucket = createAdminClient().storage.from(BUCKET_COMUNICADOS);
  const saida = [];
  for (const a of anexos) {
    const { data, error } = await bucket.download(a.caminho);
    if (error || !data) throw new Error(`Anexo indisponível: ${a.nome}`);
    saida.push({ nome: a.nome, conteudo: Buffer.from(await data.arrayBuffer()), mime: a.mime });
  }
  return saida;
}

export function htmlComunicado(assunto: string, mensagem: string): string {
  return layoutEmailSacra("Locação", assunto, mensagemHtml(mensagem), "", 640, true);
}

export function lerAnexosSalvos(v: unknown): AnexoComunicado[] {
  return Array.isArray(v)
    ? v.filter((a): a is AnexoComunicado => !!a && typeof a === "object" && typeof (a as AnexoComunicado).caminho === "string" && typeof (a as AnexoComunicado).nome === "string" && typeof (a as AnexoComunicado).mime === "string")
    : [];
}
