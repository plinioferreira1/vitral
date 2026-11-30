import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Senha do portal da administradora, guardada CIFRADA (AES-256-GCM).
 * A chave fica só na variável de ambiente `PORTAL_SENHAS_CHAVE` (32 bytes em
 * base64), nunca no banco nem no código. O id do contrato entra como dado
 * autenticado: uma senha copiada para outro contrato não abre.
 *
 * Formato gravado: `v1:<iv>:<tag>:<cifra>` (base64).
 */

export const LIMITE_SENHA = 200;

export function lerChave(base64: string | undefined): Buffer {
  const chave = Buffer.from(String(base64 ?? ""), "base64");
  if (chave.length !== 32) throw new Error("Chave das senhas de portal não configurada.");
  return chave;
}

export function erroSenha(senha: string): string | null {
  if (!senha) return "Digite a senha.";
  if (senha.length > LIMITE_SENHA) return `A senha pode ter até ${LIMITE_SENHA} caracteres.`;
  if (/[\u0000-\u001f]/.test(senha)) return "A senha tem caracteres inválidos.";
  return null;
}

export function cifrarSenha(senha: string, contratoId: string, chave: Buffer): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave, iv);
  c.setAAD(Buffer.from(contratoId, "utf8"));
  const cifra = Buffer.concat([c.update(senha, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), cifra.toString("base64")].join(":");
}

export function decifrarSenha(gravado: string, contratoId: string, chave: Buffer): string {
  const [versao, iv, tag, cifra] = gravado.split(":");
  if (versao !== "v1" || !iv || !tag || cifra === undefined) throw new Error("Senha gravada em formato desconhecido.");
  const d = createDecipheriv("aes-256-gcm", chave, Buffer.from(iv, "base64"));
  d.setAAD(Buffer.from(contratoId, "utf8"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(cifra, "base64")), d.final()]).toString("utf8");
}
