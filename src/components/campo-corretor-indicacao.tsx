"use client";

import { useState } from "react";
import { SelecaoPesquisavel } from "@/components/ui/selecao-pesquisavel";
import { INPUT_CLASS } from "@/components/ui/styles";

/**
 * Indicação/corretor: escolha de um cadastro existente (com busca) ou, de
 * forma explícita, "Cadastrar novo". Envia `${base}_id` OU `${base}_novo`
 * (nunca os dois) para `resolverCorretorEscolhido` no servidor. Assim um nome
 * digitado por engano não vira cadastro de corretor sem querer.
 */
export function CampoCorretorIndicacao({
  base,
  rotulo,
  corretores,
  atual = null,
}: {
  base: string;
  rotulo: string;
  corretores: { id: string; nome: string }[];
  atual?: string | null;
}) {
  const [novo, setNovo] = useState(false);
  const id = `campo-${base}`;
  return (
    <div className="min-w-0">
      <label htmlFor={novo ? `${id}-novo` : id} className="mb-1 block text-xs font-medium text-ink-muted">{rotulo}</label>
      {novo ? (
        <input
          id={`${id}-novo`}
          name={`${base}_novo`}
          required
          minLength={3}
          maxLength={120}
          autoComplete="off"
          placeholder="Nome de quem indicou (pessoa ou imobiliária)"
          className={INPUT_CLASS}
        />
      ) : (
        <SelecaoPesquisavel
          id={id}
          name={`${base}_id`}
          label={rotulo}
          opcoes={corretores}
          valorInicial={atual ?? ""}
          vazio="Sem indicação"
          placeholder="Pesquisar corretor ou indicador..."
        />
      )}
      <button
        type="button"
        onClick={() => setNovo((v) => !v)}
        className="mt-1 inline-flex min-h-9 items-center text-xs font-semibold text-brand hover:underline"
      >
        {novo ? "← Escolher da lista" : "Não está na lista? Cadastrar novo"}
      </button>
    </div>
  );
}
