"use client";

import { useState } from "react";
import { decimalParaFormulario, formatarMoedaBR, interpretarMoedaBR } from "@/lib/comissoes-financiamento-calculo";

const campo = "mt-1 block min-h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm text-ink";

export function CampoMoedaBR({ nome, valorInicial, titulo, limite, aoAlterar, obrigatorio = false }: {
  nome: string;
  valorInicial: number | null;
  titulo: string;
  limite?: number;
  aoAlterar?: (valor: number | null) => void;
  obrigatorio?: boolean;
}) {
  const [texto, setTexto] = useState(valorInicial === null ? "" : formatarMoedaBR(valorInicial));
  const valor = interpretarMoedaBR(texto);
  const invalido = texto.trim().length > 0 && (valor === null || (limite !== undefined && valor > limite + 0.005));
  return (
    <label className="text-xs font-semibold text-ink-muted">
      {titulo}
      <input type="hidden" name={nome} value={invalido ? "valor-invalido" : decimalParaFormulario(valor)} />
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={titulo}
        aria-invalid={invalido}
        required={obrigatorio}
        value={texto}
        onChange={e => {
          const novo = e.target.value;
          setTexto(novo);
          const numero = interpretarMoedaBR(novo);
          aoAlterar?.(numero !== null && (limite === undefined || numero <= limite + 0.005) ? numero : null);
        }}
        onBlur={() => { if (valor !== null && !invalido) setTexto(formatarMoedaBR(valor)); }}
        placeholder="R$ 0,00"
        className={campo + (invalido ? " border-rose-400" : "")}
      />
      {invalido && <span className="mt-1 block text-[11px] font-medium text-rose-700">
        {limite !== undefined && valor !== null && valor > limite + 0.005
          ? "O valor ultrapassa o previsto."
          : "Informe o valor em reais, com até 2 casas decimais."}
      </span>}
    </label>
  );
}
