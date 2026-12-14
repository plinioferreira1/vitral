import Link from "next/link";
import { SecaoFormularioV08 } from "@/components/secao-formulario-v08";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { INPUT_CLASS, PRIMARY_BUTTON_CLASS } from "@/components/ui/styles";
import { VoltarLink } from "@/components/voltar-link";
import { CampoMoeda } from "@/components/campo-moeda";
import { CampoCPF } from "@/components/campo-cpf";
import { CondicoesPagamento } from "@/components/condicoes-pagamento";
import { BotaoSubmit } from "@/components/botao-submit";
import { criarCartaProposta } from "../actions";

const campoClasse = `${INPUT_CLASS} min-h-11 text-base sm:text-sm`;


export default function NovaCartaPropostaPage() {
  return (
    <div className="mx-auto w-full min-w-0 space-y-4">
      <div>
        <VoltarLink href="/propostas" label="Cartas Proposta" />
        <CabecalhoPagina destaque titulo="Nova carta proposta" descricao={<>
          Depois de criar, você vai poder copiar o link de assinatura do proponente, ou passar o
          celular/tablet pra assinar na hora.
        </>} />
      </div>

      <form
        action={criarCartaProposta}
        className="v08-form space-y-4"
      >
        <SecaoFormularioV08 titulo="Proponente (comprador)" tom="marca">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <label className="block text-sm font-medium text-ink">Nome completo do proponente<input name="proponente_nome"
              required
              placeholder="Nome completo"
              className={campoClasse}
            /></label>
            <label className="block text-sm font-medium text-ink">CPF do proponente<CampoCPF name="proponente_cpf" className={campoClasse} /></label>
          </div>
        </SecaoFormularioV08>

        <details className="v08-card v08-ouro group rounded-xl border border-border bg-surface p-4 shadow-sm">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">
            + Adicionar segundo proponente
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <label className="block text-sm font-medium text-ink">Nome completo do segundo proponente<input name="segundo_proponente_nome"
              placeholder="Nome completo"
              className={campoClasse}
            /></label>
            <label className="block text-sm font-medium text-ink">CPF do segundo proponente<CampoCPF name="segundo_proponente_cpf" className={campoClasse} /></label>
          </div>
        </details>

        <SecaoFormularioV08 titulo="Imóvel e valor da proposta" tom="azul">
        <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="imovel" className="mb-1 block text-xs font-medium text-ink-muted">
            Imóvel (referência da proposta)
          </label>
          <input id="imovel" name="imovel"
            required
            placeholder="Ex: Apartamento 1402 Bloco A/B, Residencial Duetto"
            className={campoClasse}
          />
        </div>

        <div>
          <label htmlFor="codigo_san" className="mb-1 block text-xs font-medium text-ink-muted">Código SAN</label>
          <input id="codigo_san" name="codigo_san" placeholder="Opcional" className={campoClasse} />
        </div>

        <div>
          <label htmlFor="valor_total" className="mb-1 block text-xs font-medium text-ink-muted">
            Valor total da proposta
          </label>
          <CampoMoeda id="valor_total" className={campoClasse} name="valor_total" placeholder="735.000,00" />
        </div>

        </div>
        </SecaoFormularioV08>

        <SecaoFormularioV08 titulo="Condições de pagamento" tom="verde">
          <p className="mb-2 text-[11px] text-ink-muted">
            Uma linha pra cada forma de pagamento (ex: entrada, FGTS, financiamento). Deixe em
            branco as que não usar.
          </p>
          <CondicoesPagamento />
        </SecaoFormularioV08>

        <SecaoFormularioV08 titulo="Validade e observações" tom="ouro">
        <div>
          <label htmlFor="prazo_dias_validade" className="mb-1 block text-xs font-medium text-ink-muted">
            Prazo de validade da proposta (dias úteis)
          </label>
          <input id="prazo_dias_validade" name="prazo_dias_validade"
            type="number"
            defaultValue={5}
            className={`${campoClasse} max-w-[140px]`}
          />
        </div>

        <div>
          <label htmlFor="observacoes" className="mb-1 block text-xs font-medium text-ink-muted">
            Observações (opcional)
          </label>
          <textarea id="observacoes" name="observacoes"
            rows={3}
            placeholder="Alguma condição especial da proposta"
            className={campoClasse}
          />
        </div>

        </SecaoFormularioV08>
        <div className="v08-form-actions flex flex-wrap items-center justify-between gap-2">
          <Link href="/propostas" className="inline-flex items-center rounded-lg border border-border px-4 text-sm font-medium text-ink-muted hover:bg-background">Voltar</Link>
          <BotaoSubmit className={`${PRIMARY_BUTTON_CLASS} flex-1 sm:flex-none`}>
          Criar proposta
        </BotaoSubmit>
        </div>
      </form>
    </div>
  );
}
