"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { registrarArquivo } from "./actions";

const LADO_MAXIMO = 1800;

/** Reduz e converte a foto para JPEG no navegador (PDF menor, envio rápido). */
async function prepararImagem(arquivo: File): Promise<Blob> {
  let origem: ImageBitmap | HTMLImageElement;
  let liberar = () => {};
  try {
    // Alguns aparelhos Safari não conseguem decodificar um arquivo com
    // createImageBitmap; o <img> nativo fornece uma alternativa segura.
    try {
      const bitmap = await createImageBitmap(arquivo);
      origem = bitmap;
      liberar = () => bitmap.close();
    } catch {
      const url = URL.createObjectURL(arquivo);
      try {
        const imagem = new Image();
        await new Promise<void>((resolve, reject) => {
          imagem.onload = () => resolve();
          imagem.onerror = () => reject(new Error("Imagem não suportada neste dispositivo."));
          imagem.src = url;
        });
        origem = imagem;
        liberar = () => URL.revokeObjectURL(url);
      } catch (erro) {
        URL.revokeObjectURL(url);
        throw erro;
      }
    }
    const escala = Math.min(1, LADO_MAXIMO / Math.max(origem.width, origem.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(origem.width * escala));
    canvas.height = Math.max(1, Math.round(origem.height * escala));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível processar a imagem.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(origem, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível converter a imagem."))), "image/jpeg", 0.84)
    );
  } finally {
    liberar();
  }
}

export function Uploader({
  avaliacaoId,
  tenantId,
  tipo,
  comparavelId,
  aceitaPdf = false,
  multiplo = true,
  rotulo,
  compacto = false,
}: {
  avaliacaoId: string;
  tenantId: string;
  tipo: "imovel" | "vistoria" | "mapa" | "matricula" | "anexo" | "comparavel";
  comparavelId?: string;
  aceitaPdf?: boolean;
  multiplo?: boolean;
  rotulo: string;
  compacto?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [progresso, setProgresso] = useState("");

  async function enviar(arquivos: FileList | null) {
    if (!arquivos || arquivos.length === 0 || enviando) return;
    const selecionados = Array.from(arquivos).slice(0, 12);
    const erros: string[] = [];
    let enviados = 0;
    setEnviando(true);
    setMensagem(null);
    setProgresso(`Preparando 1 de ${selecionados.length}...`);
    try {
      const supabase = createClient();
      for (const [indice, arquivo] of selecionados.entries()) {
        setProgresso(`Enviando ${indice + 1} de ${selecionados.length}: ${arquivo.name}`);
        try {
          const ehPdf = arquivo.type === "application/pdf";
          if (ehPdf && !aceitaPdf) throw new Error("aqui só entram imagens.");
          if (!ehPdf && !arquivo.type.startsWith("image/")) throw new Error("formato não aceito.");
          const conteudo = ehPdf ? arquivo : await prepararImagem(arquivo);
          if (conteudo.size > 10 * 1024 * 1024) throw new Error("arquivo maior que 10 MB.");
          const mime = ehPdf ? "application/pdf" : "image/jpeg";
          const caminho = `${tenantId}/${avaliacaoId}/${tipo}/${crypto.randomUUID()}.${ehPdf ? "pdf" : "jpg"}`;
          const { error } = await supabase.storage.from("avaliacoes").upload(caminho, conteudo, { contentType: mime, upsert: false });
          if (error) throw new Error(error.message);
          const resultado = await registrarArquivo({
            avaliacaoId,
            tipo: tipo === "comparavel" ? "anexo" : tipo,
            caminho,
            nome: arquivo.name,
            mime,
            tamanho: conteudo.size,
            comparavelId,
          });
          if (!resultado.ok) throw new Error(resultado.erro ?? "falha ao registrar.");
          enviados += 1;
        } catch (erro) {
          erros.push(`${arquivo.name}: ${erro instanceof Error ? erro.message : "falha no envio."}`);
        }
      }
      setMensagem(erros.length ? erros.join(" ") : null);
    } catch {
      setMensagem("Não foi possível iniciar o envio. Confira sua conexão e tente novamente.");
    } finally {
      setEnviando(false);
      setProgresso("");
      if (inputRef.current) inputRef.current.value = "";
      // Atualiza os anexos registrados, mesmo quando parte de um lote falhou.
      if (enviados > 0) router.refresh();
    }
  }

  return (
    <div>
      <label
        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border-strong bg-background font-medium text-ink-muted hover:border-brand hover:text-brand ${
          compacto ? "min-h-11 px-3 py-2 text-xs" : "min-h-11 px-4 py-3 text-sm"
        } ${enviando ? "pointer-events-none opacity-70" : ""} focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20`}
      >
        {enviando ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
        {enviando ? "Enviando…" : rotulo}
        <input
          ref={inputRef}
          type="file"
          accept={aceitaPdf ? "image/*,application/pdf" : "image/*"}
          multiple={multiplo}
          className="sr-only"
          onChange={(e) => { void enviar(e.target.files); }}
        />
      </label>
      {enviando && <p role="status" aria-live="polite" className="mt-2 break-words text-xs text-ink-muted">{progresso}</p>}
      {mensagem && <p role="alert" className="mt-2 break-words text-xs text-rose-700">{mensagem}</p>}
    </div>
  );
}
