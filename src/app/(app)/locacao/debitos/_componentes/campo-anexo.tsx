"use client";

import { useState } from "react";
import { Loader2, Paperclip } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/** Envia o boleto/DAR para a pasta privada e entrega o caminho ao formulário. */
export function CampoAnexo({ tenantId, contratoId, rotulo }: { tenantId: string; contratoId: string; rotulo: string }) {
  const [caminho, setCaminho] = useState("");
  const [nome, setNome] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(null);
    if (arquivo.size > 10 * 1024 * 1024) {
      setErro("Arquivo maior que 10 MB.");
      return;
    }
    if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
      setErro("Envie PDF ou imagem (JPG, PNG).");
      return;
    }
    setEnviando(true);
    try {
      const extensao = arquivo.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
      const destino = `${tenantId}/${contratoId}/${crypto.randomUUID()}.${extensao}`;
      const { error } = await createClient().storage.from("debitos-locacao").upload(destino, arquivo, { contentType: arquivo.type, upsert: false });
      if (error) throw new Error(error.message);
      setCaminho(destino);
      setNome(arquivo.name);
    } catch (error) {
      setErro(`Não foi possível anexar o arquivo: ${error instanceof Error ? error.message : "tente novamente."}`);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div>
      <input type="hidden" name="anexo_caminho" value={caminho} />
      <input type="hidden" name="anexo_nome" value={nome} />
      <label className={`inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border-strong bg-background px-3 py-2.5 text-xs font-medium text-ink-muted hover:border-brand hover:text-brand focus-within:ring-2 focus-within:ring-brand/30 ${enviando ? "pointer-events-none opacity-70" : ""}`}>
        {enviando ? <Loader2 size={14} className="animate-spin" /> : <Paperclip size={14} />}
        <span className="min-w-0 break-all">{enviando ? "Enviando…" : nome ? `Anexado: ${nome}` : rotulo}</span>
        <input type="file" accept="application/pdf,image/*" className="sr-only" disabled={enviando} onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {enviando && <p role="status" aria-live="polite" className="mt-1 text-xs text-ink-muted">Enviando anexo para a pasta privada…</p>}
      {erro && <p role="alert" className="mt-1 break-words text-xs text-rose-700">{erro}</p>}
    </div>
  );
}
