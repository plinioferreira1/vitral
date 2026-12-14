import type { Negociacao } from "@/lib/negociacoes/regras";
import { hojeISO } from "@/lib/data-br";
import { BotaoEnviar } from "@/components/botao-enviar";
import { CampoMoeda } from "@/components/campo-moeda";
import { CampoMascarado } from "@/components/financeiro/campo-mascarado";
import { SelecaoPesquisavel } from "@/components/ui/selecao-pesquisavel";
import {
  INPUT_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from "@/components/ui/styles";
import Link from "next/link";
import { salvarNegociacao } from "./actions";
import { AvisoDuplicidade } from "./aviso-duplicidade";
import { CampoFluxoPagamento } from "./campo-fluxo-pagamento";
import { lerFluxo } from "@/lib/negociacoes/fluxo";
import type { ReactNode } from "react";

function Campo({
  nome,
  titulo,
  dica,
  className = "",
  children,
}: {
  nome: string;
  titulo: string;
  dica?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`min-w-0 space-y-1.5 ${className}`}>
      <label htmlFor={nome} className="block text-sm font-medium text-ink">
        {titulo}
      </label>
      {children}
      {dica && (
        <p id={`${nome}-dica`} className="text-xs leading-5 text-ink-muted">
          {dica}
        </p>
      )}
    </div>
  );
}

function Secao({
  titulo,
  descricao,
  children,
  tom = "marca",
}: {
  titulo: string;
  descricao?: string;
  tom?: "marca" | "azul" | "verde" | "ouro";
  children: ReactNode;
}) {
  return (
    <fieldset className={`v08-card v08-${tom} min-w-0 rounded-xl border border-border bg-surface shadow-sm`}>
      <legend className="sr-only">{titulo}</legend>
      <div aria-hidden className="v08-form-heading rounded-t-lg px-4 py-3">
        <h3 className="text-sm font-semibold">{titulo}</h3>
        {descricao && (
          <p className="mt-0.5 text-sm text-ink-muted">{descricao}</p>
        )}
      </div>
      <div className="min-w-0 space-y-3 p-4 sm:p-5">{children}</div>
    </fieldset>
  );
}

export const FORM_NEGOCIACAO_ID = "form-negociacao";

/**
 * Cadastro/edição de negociação. Só o essencial é obrigatório (cliente,
 * imóvel, responsável e abertura); o restante é completado no acompanhamento.
 * Os nomes dos campos são os mesmos que `salvarNegociacao` já lê.
 */
export function FormularioNegociacao({
  id,
  negociacao: n,
  responsaveis,
  corretores,
  usuarioId,
  abertas = [],
  cancelarHref,
}: {
  id: string;
  negociacao?: Negociacao;
  responsaveis: { id: string; nome: string }[];
  corretores: { id: string; nome: string }[];
  usuarioId: string;
  abertas?: Pick<
    Negociacao,
    "id" | "situacao" | "cliente_nome" | "imovel_endereco" | "codigo_san"
  >[];
  cancelarHref?: string;
}) {
  const opcoesCorretor =
    n?.corretor_id && !corretores.some((c) => c.id === n.corretor_id)
      ? [
          ...corretores,
          { id: n.corretor_id, nome: "Corretor do histórico (cadastro anterior)" },
        ]
      : corretores;
  return (
    <form
      id={FORM_NEGOCIACAO_ID}
      action={salvarNegociacao}
      className="v08-form space-y-4"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="versao" value={n?.atualizado_em ?? ""} />
      <p className="text-sm text-ink-muted">
        Campos com <span aria-hidden>*</span>
        <span className="sr-only">asterisco</span> são obrigatórios. O restante
        pode ser completado conforme a negociação avançar.
      </p>

      <Secao titulo="Cliente e imóvel">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Campo nome="cliente_nome" titulo="Cliente / comprador *" className="xl:col-span-2">
            <input
              id="cliente_nome"
              name="cliente_nome"
              required
              maxLength={200}
              autoComplete="off"
              defaultValue={n?.cliente_nome}
              className={INPUT_CLASS}
            />
          </Campo>
          <Campo nome="telefone" titulo="Telefone do cliente">
            <CampoMascarado
              id="telefone"
              name="telefone"
              mask="telefone"
              placeholder="(61) 99999-9999"
              defaultValue={n?.telefone}
              className={INPUT_CLASS}
            />
          </Campo>
          <Campo nome="codigo_san" titulo="Código SAN">
            <input
              id="codigo_san"
              name="codigo_san"
              maxLength={60}
              inputMode="numeric"
              autoComplete="off"
              placeholder="Ex.: 1094321"
              defaultValue={n?.codigo_san ?? ""}
              className={INPUT_CLASS}
            />
          </Campo>
          <Campo nome="imovel_endereco" titulo="Imóvel / endereço *" className="md:col-span-2 xl:col-span-3">
            <input
              id="imovel_endereco"
              name="imovel_endereco"
              required
              maxLength={500}
              autoComplete="off"
              defaultValue={n?.imovel_endereco}
              className={INPUT_CLASS}
            />
          </Campo>
          <Campo nome="vendedor_nome" titulo="Vendedor (proprietário)" dica="Obrigatório para fechar a venda.">
            <input
              id="vendedor_nome"
              name="vendedor_nome"
              maxLength={200}
              autoComplete="off"
              aria-describedby="vendedor_nome-dica"
              defaultValue={n?.vendedor_nome}
              className={INPUT_CLASS}
            />
          </Campo>
        </div>
        <AvisoDuplicidade formId={FORM_NEGOCIACAO_ID} atualId={n?.id ?? id} abertas={abertas} />
      </Secao>

      <Secao
        titulo="Proposta e responsáveis"
        tom="azul"
        descricao="Atualize o valor a cada proposta ou contraproposta: o histórico guarda a evolução."
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Campo nome="valor" titulo="Valor da proposta" dica="Valor de venda. Obrigatório (maior que zero) para fechar.">
            <CampoMoeda
              id="valor"
              name="valor"
              defaultValue={n?.valor || null}
              className={`${INPUT_CLASS} w-full`}
            />
          </Campo>
          <Campo nome="corretor_id" titulo="Corretor">
            <SelecaoPesquisavel
              id="corretor_id"
              name="corretor_id"
              label="Corretor"
              opcoes={opcoesCorretor}
              valorInicial={n?.corretor_id ?? ""}
              vazio="A definir"
            />
          </Campo>
          <Campo nome="responsavel_id" titulo="Responsável pelo acompanhamento *">
            <select
              id="responsavel_id"
              name="responsavel_id"
              required
              defaultValue={n?.responsavel_id ?? usuarioId}
              className={INPUT_CLASS}
            >
              <option value="">Selecione</option>
              {responsaveis.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nome}
                </option>
              ))}
            </select>
          </Campo>
          <Campo nome="previsao_fechamento" titulo="Previsão de fechamento">
            <input
              id="previsao_fechamento"
              name="previsao_fechamento"
              type="date"
              min="2000-01-01"
              max="2100-12-31"
              defaultValue={n?.previsao_fechamento ?? ""}
              className={INPUT_CLASS}
            />
          </Campo>
        </div>
      </Secao>

      <Secao
        titulo="Fluxo de pagamento"
        tom="verde"
        descricao="Como o comprador vai pagar: entrada, financiamento, FGTS, parcelas… Opcional, mas permite filtrar as negociações pela forma de pagamento."
      >
        <CampoFluxoPagamento formId={FORM_NEGOCIACAO_ID} inicial={lerFluxo(n?.fluxo_pagamento)} />
      </Secao>

      <Secao titulo="Acompanhamento" tom="ouro">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Campo nome="proxima_acao" titulo="Próxima ação" className="md:col-span-2">
            <input
              id="proxima_acao"
              name="proxima_acao"
              maxLength={500}
              defaultValue={n?.proxima_acao}
              placeholder="Ex.: retorno sobre a contraproposta"
              className={INPUT_CLASS}
            />
          </Campo>
          <Campo nome="data_acompanhamento" titulo="Data do próximo contato">
            <input
              id="data_acompanhamento"
              name="data_acompanhamento"
              type="date"
              min="2000-01-01"
              max="2100-12-31"
              defaultValue={n?.data_acompanhamento ?? ""}
              className={INPUT_CLASS}
            />
          </Campo>
          <Campo nome="data_abertura" titulo="Data de abertura *">
            <input
              id="data_abertura"
              name="data_abertura"
              type="date"
              required
              min="2000-01-01"
              max={hojeISO()}
              defaultValue={n?.data_abertura ?? hojeISO()}
              className={INPUT_CLASS}
            />
          </Campo>
        </div>
        <Campo
          nome="observacoes"
          titulo="Observações"
          dica="Ex.: prazo de desocupação, condições especiais, móveis que ficam no imóvel."
        >
          <textarea
            id="observacoes"
            name="observacoes"
            maxLength={10000}
            rows={4}
            aria-describedby="observacoes-dica"
            defaultValue={n?.observacoes}
            className={INPUT_CLASS}
          />
        </Campo>
      </Secao>

      <div className="v08-form-actions flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {cancelarHref && (
          <Link href={cancelarHref} className={SECONDARY_BUTTON_CLASS}>
            Cancelar
          </Link>
        )}
        <BotaoEnviar className={PRIMARY_BUTTON_CLASS} textoEnviando="Salvando…">
          {n ? "Salvar alterações" : "Cadastrar negociação"}
        </BotaoEnviar>
      </div>
    </form>
  );
}
