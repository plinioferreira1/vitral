import Link from "next/link";
import { SecaoFormularioV08 } from "@/components/secao-formulario-v08";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { INPUT_CLASS, PRIMARY_BUTTON_CLASS } from "@/components/ui/styles";
import { VoltarLink } from "@/components/voltar-link";
import { CampoMoeda } from "@/components/campo-moeda";
import { BotaoSubmit } from "@/components/botao-submit";
import { hojeISO } from "@/lib/data-br";
import { criarTermoVisita } from "../actions";
import { AssinaturaFicha } from "./assinatura-ficha";

const field = INPUT_CLASS + " min-h-11 w-full text-base sm:text-sm";

export default function NovoTermoVisitaPage() {
  const hoje = hojeISO();
  return (
    <div className="mx-auto w-full min-w-0 space-y-4">
      <div><VoltarLink href="/termos-visita" label="Termos de Visita" /><CabecalhoPagina destaque titulo="Novo termo de visita" descricao="Ficha de visita no formato comercial da Sacra, com até sete imóveis, feedback e assinatura digital." /></div>
      <form action={criarTermoVisita} className="v08-form space-y-4">
        <SecaoFormularioV08 titulo="Imóveis visitados" tom="marca">
          <p className="mb-3 text-xs text-ink-muted">Preencha o primeiro imóvel e acrescente outros, se necessário. Até sete imóveis na mesma visita.</p>
          <div className="overflow-x-auto rounded-xl border border-border"><table className="min-w-[580px] w-full text-sm"><thead className="bg-background text-left text-xs text-ink-muted"><tr><th className="px-3 py-3">#</th><th>Imóvel visitado / endereço</th><th>Código</th><th>Valor (R$)</th></tr></thead><tbody>{Array.from({length:7},(_,i)=><tr key={i} className="border-t border-border"><td className="px-3 text-xs text-ink-muted">{String.fromCharCode(97+i)}</td><td className="p-1"><input name={i===0?"imovel":`imovel_${i}`} required={i===0} aria-label={`Imóvel ${i+1}`} className={field} placeholder={i===0?"Endereço ou identificação do imóvel":""}/></td><td className="p-1"><input name={i===0?"codigo_imovel":`codigo_imovel_${i}`} aria-label={`Código do imóvel ${i+1}`} className={field}/></td><td className="p-1"><CampoMoeda name={i===0?"valor_imovel":`valor_imovel_${i}`} className={field} placeholder="0,00"/></td></tr>)}</tbody></table></div>
        </SecaoFormularioV08>
        <SecaoFormularioV08 titulo="Cliente" tom="azul">
          <label className="block text-sm">Nome completo<input name="cliente_nome" required className={field}/></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm">CPF<input name="cliente_cpf_informado" className={field}/></label><label className="block text-sm">RG<input name="cliente_rg_informado" className={field}/></label></div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm">Telefone(s)<input name="cliente_telefone" type="tel" className={field}/></label><label className="block text-sm">E-mail<input name="cliente_email" type="email" className={field}/></label></div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm">Data<input name="data_visita" type="date" defaultValue={hoje} className={field}/></label><label className="block text-sm">Hora<input name="hora_visita" type="time" className={field}/></label></div>

        </SecaoFormularioV08>
        <SecaoFormularioV08 titulo="Feedback da visita" tom="ouro">
          <p className="text-sm text-ink-muted">Nota atribuída ao imóvel (0 = muito ruim; 10 = excelente)</p>
          <div className="flex flex-wrap gap-3">{Array.from({length:11},(_,nota)=><label key={nota} className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background/50 px-3 text-sm"><input type="radio" name="nota" value={nota}/>{nota}</label>)}</div>
          <div className="space-y-2 text-sm">{[
            ["vai_fazer_proposta","Gostou e vai fazer proposta."],
            ["vai_voltar","Gostou mas vai querer voltar no imóvel."],
            ["vai_manter_consideracao","Gostou e vai manter este imóvel nas suas considerações."],
            ["nao_gostou_quer_outras","Não gostou do imóvel e quer ver outras opções."]
          ].map(([value,label])=><label key={value} className="flex items-start gap-3"><input type="radio" name="feedback" value={value} className="mt-1"/><span>{label}</span></label>)}</div>
        </SecaoFormularioV08>
        <SecaoFormularioV08 titulo="Observações" tom="azul"><textarea name="observacoes" rows={4} className={field} placeholder="Observações sobre as visitas e preferências do cliente"/></SecaoFormularioV08>


        <section className="v08-card v08-verde min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm"><AssinaturaFicha /></section>
        <div className="v08-form-actions flex flex-wrap items-center justify-between gap-2"><Link href="/termos-visita" className="inline-flex items-center rounded-lg border border-border px-4 text-sm font-medium text-ink-muted hover:bg-background">Voltar</Link><BotaoSubmit className={PRIMARY_BUTTON_CLASS+" min-h-11 flex-1 sm:flex-none"}>Salvar termo assinado</BotaoSubmit></div>
      </form>
    </div>
  );
}
