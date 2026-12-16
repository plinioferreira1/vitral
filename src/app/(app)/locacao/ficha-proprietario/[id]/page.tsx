import { notFound } from "next/navigation";
import Link from "next/link";
import { Download, FileSignature, FileText } from "lucide-react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { VoltarLink } from "@/components/voltar-link";
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { obterFichaProprietario } from "@/lib/ficha-proprietario/acesso";
import { camposVisiveis, ETAPAS_PROPRIETARIO, TIPOS_CONTA_IMOVEL, TIPOS_DOCUMENTO_PROPRIETARIO, validarContas, type DadosProprietario } from "@/lib/ficha-proprietario/campos";

export default async function DetalheProprietarioPage({ params }: { params: Promise<{id:string}> }) {
  const { id } = await params;
  const { ficha } = await obterFichaProprietario(id);
  if (!ficha) notFound();
  const dados = ficha.dados as DadosProprietario;
  const documentos = validarContas(ficha.documentos) ?? [];
  return <div className="mx-auto w-full min-w-0 space-y-4">
    <VoltarLink href="/locacao/ficha-proprietario" label="Fichas de proprietários" />
    <CabecalhoPagina destaque titulo={ficha.proprietario_nome ?? "Ficha do proprietário"} descricao={ficha.imovel_referencia ?? ""} acao={<div className="flex flex-wrap gap-2"><Link href={"/locacao/contratos?ficha_proprietario=" + id} className={SECONDARY_BUTTON_CLASS}><FileSignature size={16}/> Gerar contrato (CPS)</Link><a href={"/locacao/ficha-proprietario/" + id + "/pdf"} className={PRIMARY_BUTTON_CLASS}><Download size={16}/> PDF assinado</a></div>} />
    {!dados.modalidade_locacao && <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Modalidade de locação não informada nesta ficha (enviada pela tela anterior à escolha). Confirme com o proprietário se prefere locação tradicional ou garantida.</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      {ETAPAS_PROPRIETARIO.map((s,i) => <section key={s.titulo} className={CARD_CLASS + " p-4"}>
        <h2 className="border-b border-border pb-3 font-semibold text-brand">{s.titulo}</h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{camposVisiveis(i,dados).filter(c => dados[c.chave]).map(c => <div key={c.chave} className={c.largo ? "sm:col-span-2" : ""}><dt className="text-xs text-ink-muted">{c.rotulo}</dt><dd className="mt-0.5 break-words text-sm font-medium text-ink">{dados[c.chave]}</dd></div>)}</dl>
      </section>)}
      <section className={CARD_CLASS + " p-4"}>
        <h2 className="border-b border-border pb-3 font-semibold text-brand">Documento com foto</h2>
        <div className="mt-3 divide-y divide-border">
          {TIPOS_DOCUMENTO_PROPRIETARIO.map(t => { const doc = documentos.find(d => d.tipo === t.chave); return <div key={t.chave} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0"><p className="text-sm font-semibold text-ink">{t.rotulo}</p><p className="mt-0.5 break-all text-xs text-ink-muted">{doc?.nome || "Não anexado"}</p></div>
            {doc && <a href={"/locacao/ficha-proprietario/" + id + "/documentos/" + t.chave} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline"><FileText size={16} /> Baixar</a>}
          </div>; })}
        </div>
        {!documentos.some(d => d.tipo.startsWith("documento_")) && <p className="mt-2 text-xs text-ink-muted">Ficha enviada sem documento com foto — peça ao proprietário pelo atendimento.</p>}
      </section>
      <section className={CARD_CLASS + " p-4"}>
        <h2 className="border-b border-border pb-3 font-semibold text-brand">Contas e encargos</h2>
        <div className="mt-3 divide-y divide-border">
          {TIPOS_CONTA_IMOVEL.map(t => { const doc = documentos.find(d => d.tipo === t.chave); return <div key={t.chave} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0"><p className="text-sm font-semibold text-ink">{t.rotulo}</p><p className="mt-0.5 break-all text-xs text-ink-muted">{doc?.nome || "Não anexada"}</p></div>
            {doc && <a href={"/locacao/ficha-proprietario/" + id + "/documentos/" + t.chave} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline"><FileText size={16} /> Baixar</a>}
          </div>; })}
        </div>
      </section>
    </div>
    <section className={CARD_CLASS + " p-4"}>
      <h2 className="font-semibold text-brand">Declaração e assinatura</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{ficha.declaracao}</p>
      {ficha.recebido_em && <p className="mt-3 text-xs text-ink-muted">Recebida em {new Date(ficha.recebido_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>}
      <p className="mt-2 text-xs text-ink-muted">A imagem da assinatura consta no PDF. Confira os dados e a titularidade antes de utilizar as informações para repasse.</p>
    </section>
  </div>;
}
