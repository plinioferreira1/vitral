"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, FileUp, Trash2 } from "lucide-react";
import { BotaoEnviar } from "@/components/botao-enviar";
import { CanvasAssinatura } from "@/components/canvas-assinatura";
import { createClient } from "@/lib/supabase/client";
import { APRESENTACAO_LOCACAO, MODALIDADES_LOCACAO, BUCKET_PROPRIETARIOS, DECLARACAO_PROPRIETARIO, ETAPAS_PROPRIETARIO, LIMITE_CONTA, MIMES_CONTAS, TIPOS_ANEXO_PROPRIETARIO, TIPOS_CONTA_IMOVEL, TIPOS_DOCUMENTO_PROPRIETARIO, camposVisiveis, rotuloAnexo, validarDadosProprietario, type DadosProprietario } from "@/lib/ficha-proprietario/campos";
import { concluirFichaProprietario, prepararFichaProprietario } from "./actions";

const PASSOS = ["Proprietário", "Imóvel", "Repasse", "Documentos", "Conferência e assinatura"];
const INPUT = "mt-2 min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-base text-stone-900 focus:border-[#731515] focus:outline-none focus:ring-2 focus:ring-[#731515]/20";
const PRIMARIO = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#731515] px-5 font-semibold text-white hover:bg-[#5c1111] disabled:opacity-60";
const SECUNDARIO = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-stone-300 px-4 font-semibold text-stone-700 hover:border-[#731515] disabled:opacity-60";

export function FormularioProprietario() {
  const [etapa, setEtapa] = useState(0);
  const [dados, setDados] = useState<DadosProprietario>({ tipo_pessoa: "Pessoa física" });
  const [arquivos, setArquivos] = useState<Record<string, File>>({});
  const [aceite, setAceite] = useState(false);
  const [assinatura, setAssinatura] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [progresso, setProgresso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [recebida, setRecebida] = useState(false);
  const [reservaCriada, setReservaCriada] = useState(false);
  const sessao = useRef<{ id: string; segredo: string } | undefined>(undefined);
  const topo = useRef<HTMLDivElement>(null);

  function mudarEtapa(n: number) {
    setErro("");
    if (etapa === 4 && n !== 4) { setAssinatura(null); setAceite(false); }
    setEtapa(n);
    topo.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function avancar() {
    if (etapa < 3) {
      const resultado = validarDadosProprietario(dados, etapa);
      if (resultado.erros.length) { setErro("Confira os campos: " + resultado.erros.join(", ") + "."); return; }
    }
    mudarEtapa(etapa + 1);
  }
  function selecionarArquivo(tipo: string, arquivo?: File) {
    if (!arquivo) return;
    if (arquivo.size <= 0 || arquivo.size > LIMITE_CONTA || !MIMES_CONTAS.some(m => m === arquivo.type)) {
      setErro("Selecione um PDF, JPG, PNG ou WebP de até 10 MB.");
      return;
    }
    setErro("");
    setArquivos(a => ({ ...a, [tipo]: arquivo }));
  }
  function remover(tipo: string) {
    setArquivos(a => { const novo = { ...a }; delete novo[tipo]; return novo; });
  }
  function campoAnexo(t: { chave: string; rotulo: string }, vazio: string) {
    return <div key={t.chave} className="rounded-xl border border-stone-200 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1"><p className="font-semibold text-stone-900">{t.rotulo}</p><p className="mt-1 break-all text-xs text-stone-500">{arquivos[t.chave]?.name || vazio}</p></div>
        {arquivos[t.chave] ? <button type="button" disabled={reservaCriada || enviando} onClick={() => remover(t.chave)} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-stone-200 px-3 text-sm text-stone-600 disabled:opacity-50"><Trash2 size={15}/> Remover</button> :
          <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-[#731515] focus-within:ring-2 focus-within:ring-[#731515]/30">
            <FileUp size={16} /> Anexar<input type="file" aria-label={"Anexar " + t.rotulo} className="sr-only" accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={reservaCriada || enviando} onChange={ev => { selecionarArquivo(t.chave, ev.currentTarget.files?.[0]); ev.currentTarget.value = ""; }} />
          </label>}
      </div>
    </div>;
  }
  async function enviar() {
    if (etapa < 4) { avancar(); return; }
    if (enviando || !aceite || !assinatura) { setErro("Confirme a declaração e faça sua assinatura."); return; }
    const { dados: validados, erros } = validarDadosProprietario(dados);
    if (erros.length) {
      const alvo = ETAPAS_PROPRIETARIO.findIndex((_, i) => validarDadosProprietario(dados, i).erros.length > 0);
      if (alvo >= 0) { mudarEtapa(alvo); setErro("Confira os campos: " + validarDadosProprietario(dados, alvo).erros.join(", ") + "."); return; }
      setErro("Confira: " + erros.join(", ") + "."); return;
    }
    setEnviando(true); setErro(""); setProgresso("Preparando envio seguro…");
    try {
      const anexos = Object.entries(arquivos).map(([tipo, f]) => ({ tipo, nome: f.name, mime: f.type, tamanho: f.size }));
      const preparado = await prepararFichaProprietario(validados, assinatura, aceite, anexos, sessao.current);
      if (!preparado.ok) { setErro(preparado.erro); return; }
      sessao.current = preparado.sessao; setReservaCriada(true);
      const storage = createClient().storage.from(BUCKET_PROPRIETARIOS);
      for (let i = 0; i < preparado.uploads.length; i++) {
        const u = preparado.uploads[i]; const f = arquivos[u.tipo];
        if (!f) { setErro("Um anexo não está disponível. Tente novamente."); return; }
        setProgresso("Enviando anexo " + (i + 1) + " de " + preparado.uploads.length + "…");
        const { error } = await storage.uploadToSignedUrl(u.caminho, u.token, f, { contentType: f.type, upsert: false });
        if (error) { setErro("Não foi possível enviar " + rotuloAnexo(u.tipo) + ". Tente novamente; os arquivos já recebidos serão aproveitados."); return; }
      }
      setProgresso("Conferindo e concluindo a ficha…");
      const final = await concluirFichaProprietario(preparado.sessao, validados, assinatura, aceite);
      if (!final.ok) { setErro(final.erro || "Não foi possível concluir. Tente novamente."); return; }
      setRecebida(true); setDados({}); setArquivos({}); setAssinatura(null); setAceite(false); sessao.current = undefined;
    } catch {
      setErro("A conexão foi interrompida. Mantenha esta página aberta e tente novamente.");
    } finally { setEnviando(false); setProgresso(""); }
  }

  if (recebida) return <section className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
    <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
    <h2 className="mt-4 text-2xl font-bold text-stone-900">Ficha enviada com sucesso</h2>
    <p className="mt-2 text-sm text-stone-600">Recebemos seu cadastro e seus anexos. A equipe de locação da SACRA fará a conferência para dar continuidade à captação.</p>
  </section>;

  return <div ref={topo} className="scroll-mt-4">
    <div className="mb-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2 text-sm"><span className="font-semibold text-[#731515]">{PASSOS[etapa]}</span><span className="text-stone-500">Etapa {etapa + 1} de {PASSOS.length}</span></div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-[#731515] transition-all" style={{ width: ((etapa + 1) / PASSOS.length * 100) + "%" }} /></div>
      <ol className="mt-3 hidden grid-cols-5 gap-2 text-center text-xs sm:grid">
        {PASSOS.map((p,i) => <li key={p} className={i === etapa ? "font-bold text-[#731515]" : i < etapa ? "text-emerald-700" : "text-stone-400"} aria-current={i === etapa ? "step" : undefined}>{p}</li>)}
      </ol>
    </div>
    <form action={enviar} className="space-y-5 rounded-2xl border border-stone-200 border-t-[3px] border-t-[#731515] bg-white p-5 shadow-sm sm:p-8">
      {etapa < 3 && <>
        <div><h2 className="text-xl font-bold text-stone-900">{ETAPAS_PROPRIETARIO[etapa].titulo}</h2><p className="mt-1 text-sm text-stone-600">{ETAPAS_PROPRIETARIO[etapa].descricao}</p></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {camposVisiveis(etapa, dados).map(c => c.chave === "modalidade_locacao" ? <fieldset key={c.chave} className="space-y-4 border-t border-stone-100 pt-5 sm:col-span-2">
            <legend className="sr-only">{c.rotulo}</legend>
            <div className="space-y-3 rounded-xl bg-[#f7f5f2] p-4 text-sm leading-6 text-stone-700 sm:p-5">
              <h3 className="text-base font-bold text-stone-900">Como funciona a administração da SACRA</h3>
              {APRESENTACAO_LOCACAO.processo.map(t => <p key={t}>{t}</p>)}
              <h4 className="pt-1 font-semibold text-stone-900">Nossos custos</h4>
              <div><p className="font-semibold text-stone-800">1. Taxa de locação</p><p>{APRESENTACAO_LOCACAO.taxaLocacao}</p></div>
              <div><p className="font-semibold text-stone-800">2. Taxa de administração</p><p>{APRESENTACAO_LOCACAO.taxaAdministracao}</p></div>
            </div>
            <p className="text-sm font-semibold text-stone-800">Qual modalidade de locação você prefere?<span className="ml-0.5 text-[#731515]">*</span></p>
            <div className="grid gap-3 sm:grid-cols-2">
              {MODALIDADES_LOCACAO.map(m => { const marcado = dados[c.chave] === m.valor; return <label key={m.valor} className={"flex cursor-pointer gap-3 rounded-xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-[#731515]/30 " + (marcado ? "border-[#731515] bg-[#731515]/[.04]" : "border-stone-200 hover:border-stone-300")}>
                <input type="radio" name="modalidade_locacao" value={m.valor} checked={marcado} disabled={enviando} onChange={() => setDados(d => ({ ...d, [c.chave]: m.valor }))} className="mt-1 h-5 w-5 shrink-0 accent-[#731515]" />
                <span className="min-w-0"><span className="block font-bold text-stone-900">Locação {m.valor.toLowerCase()}</span><span className="mt-1 block text-sm leading-6 text-stone-600">{m.descricao}</span></span>
              </label>; })}
            </div>
          </fieldset> : <label key={c.chave} className={"block text-sm font-semibold text-stone-800 " + (c.largo ? "sm:col-span-2" : "")}>
            {c.rotulo}{c.opcional ? <span className="ml-1 text-xs font-normal text-stone-500">(opcional)</span> : <span className="ml-0.5 text-[#731515]">*</span>}
            {c.opcoes ? <select value={dados[c.chave] ?? ""} disabled={enviando} onChange={ev => setDados(d => ({ ...d, [c.chave]: ev.target.value }))} className={INPUT}><option value="">Selecione</option>{c.opcoes.map(o => <option key={o}>{o}</option>)}</select> :
              <input type={c.tipo ?? "text"} value={dados[c.chave] ?? ""} disabled={enviando} maxLength={500} autoComplete="off" onChange={ev => setDados(d => ({ ...d, [c.chave]: ev.target.value }))} className={INPUT} />}
          </label>)}
        </div>
      </>}
      {etapa === 3 && <>
        <div><h2 className="text-xl font-bold">Documentos</h2><p className="mt-1 text-sm text-stone-600">PDF, JPG, PNG ou WebP · até 10 MB por arquivo. Pode ser foto tirada pelo celular, desde que legível.</p></div>
        <section className="space-y-3">
          <div><h3 className="font-semibold text-stone-900">Documento com foto</h3><p className="mt-1 text-sm text-stone-600">RG, CNH ou outro documento oficial com foto {dados.tipo_pessoa === "Pessoa jurídica" ? "do representante legal" : "do proprietário"}. CNH digital em PDF pode ir inteira na frente.</p></div>
          {TIPOS_DOCUMENTO_PROPRIETARIO.map(t => campoAnexo(t, t.chave === "documento_verso" ? "Nenhum arquivo anexado · se houver" : "Nenhum arquivo anexado"))}
        </section>
        <section className="space-y-3 border-t border-stone-100 pt-5">
          <div><h3 className="font-semibold text-stone-900">Contas e encargos do imóvel</h3><p className="mt-1 text-sm text-stone-600">Anexe a conta mais recente de cada serviço, se disponível.</p></div>
          {TIPOS_CONTA_IMOVEL.map(t => campoAnexo(t, "Nenhum arquivo anexado · opcional"))}
          <p className="text-xs text-stone-500">Se algum serviço não se aplicar ao imóvel, deixe em branco.</p>
        </section>
      </>}
      {etapa === 4 && <>
        <div><h2 className="text-xl font-bold">Conferência e assinatura</h2><p className="mt-1 text-sm text-stone-600">Confira os dados fornecidos antes de enviar. Atenção especial aos dados de repasse.</p></div>
        <div className="space-y-3">{ETAPAS_PROPRIETARIO.map((s,i) => <section key={s.titulo} className="rounded-xl border border-stone-200 p-4">
          <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-semibold text-[#731515]">{s.titulo}</h3><button type="button" disabled={enviando || reservaCriada} onClick={() => mudarEtapa(i)} className="text-xs font-semibold text-[#731515] hover:underline">Editar</button></div>
          <dl className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">{camposVisiveis(i,dados).filter(c => dados[c.chave]).map(c => <div key={c.chave} className={c.largo ? "sm:col-span-2" : ""}><dt className="text-xs text-stone-500">{c.rotulo}</dt><dd className="break-words text-sm font-medium text-stone-900">{dados[c.chave]}</dd></div>)}</dl>
        </section>)}
        <section className="rounded-xl border border-stone-200 p-4"><div className="flex items-center justify-between"><h3 className="font-semibold text-[#731515]">Documentos anexados</h3><button type="button" disabled={enviando || reservaCriada} onClick={() => mudarEtapa(3)} className="text-xs font-semibold text-[#731515] hover:underline disabled:opacity-50">Editar</button></div><ul className="mt-2 space-y-1 text-sm text-stone-600">{TIPOS_ANEXO_PROPRIETARIO.filter(t => arquivos[t.chave]).map(t => <li key={t.chave} className="break-all">{t.rotulo}: {arquivos[t.chave].name}</li>)}</ul>{Object.keys(arquivos).length === 0 && <p className="mt-2 text-sm text-stone-500">Nenhum documento anexado.</p>}</section></div>
        <label className="flex items-start gap-3 rounded-xl border border-stone-200 bg-[#f7f5f2] p-4 text-sm leading-6 text-stone-700"><input type="checkbox" checked={aceite} disabled={enviando} onChange={ev => setAceite(ev.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#731515]" /><span>{DECLARACAO_PROPRIETARIO}</span></label>
        <div className={enviando ? "pointer-events-none opacity-70" : ""}><h3 className="mb-2 text-sm font-semibold text-stone-800">Assinatura do proprietário ou representante legal</h3><CanvasAssinatura onChange={setAssinatura} /></div>
      </>}
      {erro && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{erro}</p>}
      {reservaCriada && erro && <p className="text-xs text-stone-500">Você pode tentar o mesmo envio novamente. Para alterar os dados ou os arquivos depois de iniciado o envio, será necessário abrir uma nova ficha.</p>}
      {progresso && <p role="status" className="rounded-lg bg-stone-100 p-3 text-sm text-stone-700">{progresso}</p>}
      <div className="flex flex-wrap justify-between gap-3 border-t border-stone-100 pt-4">
        {etapa > 0 ? <button type="button" disabled={enviando || reservaCriada} onClick={() => mudarEtapa(etapa - 1)} className={SECUNDARIO}><ArrowLeft size={16} /> Voltar</button> : <span />}
        {etapa < 4 ? <button type="button" onClick={avancar} className={PRIMARIO}>Continuar <ArrowRight size={16} /></button> : <BotaoEnviar className={PRIMARIO} disabled={!aceite || !assinatura || enviando} textoEnviando="Enviando ficha…">Enviar ficha</BotaoEnviar>}
      </div>
    </form>
  </div>;
}
