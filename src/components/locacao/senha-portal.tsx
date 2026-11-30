"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { INPUT_CLASS } from "@/components/ui/styles";

const BOTAO = "inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-brand hover:text-brand disabled:opacity-50";

/**
 * Senha do portal da administradora: fica escondida, aparece só ao clicar
 * (some sozinha em 30 s) e cada visualização/cópia é registrada.
 * Está dentro do formulário do contrato, por isso não tem `name` nem botão
 * de envio: tudo vai por POST/JSON para /locacao/[id]/senha-portal.
 */
export function SenhaPortal({ contratoId, existe: existeInicial, atualizadoEm }: { contratoId: string; existe: boolean; atualizadoEm: string | null }) {
  const [existe, setExiste] = useState(existeInicial);
  const [visivel, setVisivel] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [nova, setNova] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [alterada, setAlterada] = useState<string | null>(atualizadoEm);

  useEffect(() => {
    if (!visivel) return;
    const t = setTimeout(() => setVisivel(null), 30_000);
    return () => clearTimeout(t);
  }, [visivel]);

  async function chamar(acao: string, senha?: string) {
    setErro(null);
    setOcupado(acao);
    try {
      const r = await fetch(`/locacao/${contratoId}/senha-portal`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao, senha }) });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; erro?: string; senha?: string };
      if (!j.ok) setErro(j.erro ?? "Não foi possível concluir.");
      return j.ok ? j : null;
    } finally {
      setOcupado(null);
    }
  }

  async function mostrar() {
    if (visivel) return setVisivel(null);
    const r = await chamar("mostrar");
    if (r?.senha !== undefined) setVisivel(r.senha);
  }

  async function copiar() {
    const r = await chamar("copiar");
    if (r?.senha === undefined) return;
    try {
      await navigator.clipboard.writeText(r.senha);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setVisivel(r.senha);
      setErro("Não deu para copiar automaticamente; a senha foi mostrada para você copiar.");
    }
  }

  async function salvar() {
    const r = await chamar("salvar", nova);
    if (!r) return;
    setExiste(true);
    setEditando(false);
    setNova("");
    setVisivel(null);
    setAlterada(new Date().toISOString());
  }

  async function remover() {
    const r = await chamar("remover");
    if (!r) return;
    setExiste(false);
    setVisivel(null);
    setConfirmarRemocao(false);
    setAlterada(null);
  }

  return (
    <div className="sm:col-span-3">
      <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
        <KeyRound size={13} aria-hidden="true" /> Senha
      </p>
      {editando ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            autoComplete="new-password"
            value={nova}
            maxLength={200}
            onChange={(e) => setNova(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void salvar(); } }}
            aria-label="Nova senha do portal"
            className={`${INPUT_CLASS} min-h-11 w-full min-w-0 sm:w-72`}
          />
          <button type="button" disabled={!nova || !!ocupado} onClick={() => void salvar()} className={`${BOTAO} border-brand bg-brand text-white hover:text-white`}>
            {ocupado === "salvar" && <Loader2 size={14} className="animate-spin" />} Salvar senha
          </button>
          <button type="button" onClick={() => { setEditando(false); setNova(""); }} className={BOTAO}>Cancelar</button>
        </div>
      ) : existe ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-h-11 min-w-0 break-all rounded-md border border-border bg-surface px-3 py-2.5 font-mono text-sm text-ink sm:min-w-56">
            {visivel ?? "••••••••"}
          </span>
          <button type="button" disabled={!!ocupado} onClick={() => void mostrar()} className={BOTAO}>
            {ocupado === "mostrar" ? <Loader2 size={14} className="animate-spin" /> : visivel ? <EyeOff size={14} /> : <Eye size={14} />} {visivel ? "Esconder" : "Mostrar"}
          </button>
          <button type="button" disabled={!!ocupado} onClick={() => void copiar()} className={BOTAO}>
            {ocupado === "copiar" ? <Loader2 size={14} className="animate-spin" /> : copiado ? <Check size={14} /> : <Copy size={14} />} {copiado ? "Copiada" : "Copiar"}
          </button>
          <button type="button" onClick={() => setEditando(true)} className={BOTAO}>Alterar</button>
          {confirmarRemocao ? (
            <span className="flex items-center gap-2 text-xs">
              Remover a senha?
              <button type="button" disabled={!!ocupado} onClick={() => void remover()} className={`${BOTAO} border-rose-300 text-rose-700`}>Sim, remover</button>
              <button type="button" onClick={() => setConfirmarRemocao(false)} className={BOTAO}>Não</button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmarRemocao(true)} className="min-h-11 px-1 text-xs font-medium text-ink-muted hover:text-rose-700">Remover</button>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => setEditando(true)} className={BOTAO}>Cadastrar senha</button>
      )}
      {erro && <p role="alert" className="mt-1 text-xs text-rose-700">{erro}</p>}
      <p className="mt-1.5 text-[11px] text-ink-muted">
        Guardada criptografada. Quem vê ou copia fica registrado{alterada ? ` · alterada em ${new Date(alterada).toLocaleDateString("pt-BR")}` : ""}.
        A senha é salva pelo botão dela, separada do “Salvar” do contrato.
      </p>
    </div>
  );
}
