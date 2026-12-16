"use server";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { checar } from "@/lib/aviso";
import { BUCKET_PROPRIETARIOS, DECLARACAO_PROPRIETARIO, nomeObjetoConta, validarContas, validarDadosProprietarioServidor, type ContaAnexa } from "@/lib/ficha-proprietario/campos";
import type { Json } from "@/lib/database.types";

const TENANT = "fc91a390-af99-4357-95e1-e173a8213abf";
const HASH = (valor: string) => createHash("sha256").update(valor).digest("hex");
type Sessao = { id: string; segredo: string };
type Upload = { tipo: string; caminho: string; token: string };
type Preparacao = { ok: true; sessao: Sessao; uploads: Upload[] } | { ok: false; erro: string };
type Resultado = { ok: boolean; erro?: string };

function sessaoValida(s: Sessao) {
  return !!s && typeof s.id === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s.id) && typeof s.segredo === "string" && /^[0-9a-f]{64}$/.test(s.segredo);
}
function assinaturaValida(assinatura: string) {
  if (typeof assinatura !== "string" || assinatura.length > 500000 || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(assinatura)) return false;
  const b = Buffer.from(assinatura.split(",")[1], "base64");
  return b.length > 32 && b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && b.readUInt32BE(16) === 600 && b.readUInt32BE(20) === 220;
}

async function verificarEntrada(dados: unknown, assinatura: string, aceite: boolean) {
  const validado = validarDadosProprietarioServidor(dados);
  if (validado.erros.length) return { ok: false, erro: "Confira: " + validado.erros.join(", ") + "." } as const;
  if (aceite !== true || !assinaturaValida(assinatura)) return { ok: false, erro: "Confirme a declaração e assine a ficha." } as const;
  try { await (await PDFDocument.create()).embedPng(assinatura); } catch { return { ok: false, erro: "A assinatura não foi reconhecida. Limpe e assine novamente." } as const; }
  return { ok: true, dados: validado.dados } as const;
}

async function lerReserva(sessao: Sessao) {
  if (!sessaoValida(sessao)) return null;
  const admin = createAdminClient();
  const { data, error } = await admin.from("fichas_cadastrais_proprietarios")
    .select("id,status,documentos,criado_em")
    .eq("id", sessao.id).eq("tenant_id", TENANT).eq("segredo_hash", HASH(sessao.segredo)).maybeSingle();
  if (error || !data || new Date(data.criado_em).getTime() < Date.now() - 2 * 60 * 60 * 1000) return null;
  return { admin, reserva: data };
}

async function objetosEnviados(admin: ReturnType<typeof createAdminClient>, id: string) {
  const { data, error } = await admin.storage.from(BUCKET_PROPRIETARIOS).list(TENANT + "/" + id, { limit: 10 });
  if (error) return null;
  return new Map((data ?? []).map(f => [f.name, f.metadata]));
}
function arquivoConfere(doc: ContaAnexa, meta: { [key: string]: unknown } | undefined | null) {
  return !!meta && Number(meta.size) === doc.tamanho && meta.mimetype === doc.mime;
}

/** Cria uma reserva temporária apenas com metadados de anexos. Nenhum dado pessoal
 * ou bancário é registrado antes da conclusão; o segredo só permite gravar. */
export async function prepararFichaProprietario(entrada: unknown, assinatura: string, aceite: boolean, anexos: unknown, anterior?: Sessao): Promise<Preparacao> {
  const validado = await verificarEntrada(entrada, assinatura, aceite);
  if (!validado.ok) return { ok: false, erro: validado.erro };
  const documentos = validarContas(anexos);
  if (!documentos) return { ok: false, erro: "Use um PDF, JPG, PNG ou WebP por documento, com até 10 MB cada." };
  const admin = createAdminClient();
  let sessao: Sessao;
  if (anterior) {
    const contexto = await lerReserva(anterior);
    if (!contexto) return { ok: false, erro: "A sessão expirou. Abra uma nova ficha e preencha novamente." };
    if (contexto.reserva.status === "recebida") return { ok: true, sessao: anterior, uploads: [] };
    const anteriores = validarContas(contexto.reserva.documentos);
    if (JSON.stringify(anteriores) !== JSON.stringify(documentos)) return { ok: false, erro: "Os anexos foram alterados após iniciar o envio. Inicie uma nova ficha para substituí-los." };
    sessao = anterior;
  } else {
    const h = await headers();
    const ip = h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconhecido";
    const hashIp = HASH(ip + ":" + process.env.SUPABASE_SERVICE_ROLE_KEY);
    const { count, error } = await admin.from("fichas_cadastrais_proprietarios").select("id", { count: "exact", head: true })
      .eq("tenant_id", TENANT).eq("ip_criacao_hash", hashIp).gte("criado_em", new Date(Date.now() - 3600000).toISOString());
    if (error || (count ?? 0) >= 8) return { ok: false, erro: "Não foi possível abrir o envio agora. Aguarde alguns minutos ou fale com a SACRA." };
    sessao = { id: randomUUID(), segredo: randomBytes(32).toString("hex") };
    const insercao = admin.from("fichas_cadastrais_proprietarios").insert({ id: sessao.id, tenant_id: TENANT, segredo_hash: HASH(sessao.segredo), ip_criacao_hash: hashIp, documentos: documentos as unknown as NonNullable<Json> });
    if (!await checar(insercao, "preparar envio da ficha")) return { ok: false, erro: "Não foi possível preparar a ficha. Tente novamente." };
  }
  const arquivos = documentos.length ? await objetosEnviados(admin, sessao.id) : new Map();
  if (!arquivos) return { ok: false, erro: "Não foi possível conferir os anexos. Tente novamente." };
  const uploads: Upload[] = [];
  for (const d of documentos) {
    const nome = nomeObjetoConta(d);
    if (arquivoConfere(d, arquivos.get(nome))) continue;
    // A autorização permite somente um objeto e não permite sobrescrever.
    if (arquivos.has(nome)) return { ok: false, erro: "Um arquivo enviado não corresponde ao esperado. Abra uma nova ficha." };
    const caminho = TENANT + "/" + sessao.id + "/" + nome;
    const { data, error } = await admin.storage.from(BUCKET_PROPRIETARIOS).createSignedUploadUrl(caminho, { upsert: false });
    if (error || !data) return { ok: false, erro: "Não foi possível preparar os anexos. Tente novamente." };
    uploads.push({ tipo: d.tipo, caminho: data.path, token: data.token });
  }
  return { ok: true, sessao, uploads };
}

export async function concluirFichaProprietario(sessao: Sessao, entrada: unknown, assinatura: string, aceite: boolean): Promise<Resultado> {
  const validado = await verificarEntrada(entrada, assinatura, aceite);
  if (!validado.ok) return { ok: false, erro: validado.erro };
  const contexto = await lerReserva(sessao);
  if (!contexto) return { ok: false, erro: "O envio expirou. Abra uma nova ficha." };
  if (contexto.reserva.status === "recebida") return { ok: true };
  const docs = validarContas(contexto.reserva.documentos);
  if (!docs) return { ok: false, erro: "Anexos inválidos." };
  const arquivos = docs.length ? await objetosEnviados(contexto.admin, sessao.id) : new Map();
  if (!arquivos || docs.some(d => !arquivoConfere(d, arquivos.get(nomeObjetoConta(d))))) return { ok: false, erro: "Ainda faltam anexos. Tente enviar novamente." };
  const dados = validado.dados;
  // A assinatura e a declaração ficam ligadas aos dados efetivamente recebidos.
  const { data, error } = await contexto.admin.from("fichas_cadastrais_proprietarios").update({
    dados, proprietario_nome: dados.nome, imovel_referencia: dados.imovel,
    assinatura_imagem: assinatura, declaracao: DECLARACAO_PROPRIETARIO, status: "recebida", recebido_em: new Date().toISOString()
  }).eq("id", sessao.id).eq("tenant_id", TENANT).eq("segredo_hash", HASH(sessao.segredo)).eq("status", "rascunho").select("id").maybeSingle();
  if (!await checar(Promise.resolve({ error }), "concluir ficha de proprietário") || !data) return { ok: false, erro: "Não foi possível concluir a ficha. Tente novamente." };
  revalidatePath("/locacao/ficha-cadastral");
  revalidatePath("/locacao/ficha-proprietario");
  return { ok: true };
}
