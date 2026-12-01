"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { INPUT_CLASS } from "@/components/ui/styles";

export type OpcaoPesquisavel = { id: string; nome: string; detalhe?: string };

const comparavel = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("pt-BR");

/**
 * Lista suspensa com pesquisa (sem acento) para listas longas — corretores,
 * pessoas, imóveis. Envia o ID num campo oculto `name`, igual a um <select>,
 * então funciona com as Server Actions existentes sem mudar nada no servidor.
 *
 * Teclado: ↑/↓ percorrem, Enter escolhe, Esc fecha. Use o mesmo rótulo
 * (`label`) que o campo teria; `id` é ligado ao <label> para leitores de tela.
 */
export function SelecaoPesquisavel({
  id,
  name,
  label,
  opcoes,
  valorInicial = "",
  vazio = "Nenhum",
  obrigatorio = false,
  placeholder,
}: {
  id: string;
  name: string;
  label: string;
  opcoes: OpcaoPesquisavel[];
  valorInicial?: string;
  vazio?: string;
  obrigatorio?: boolean;
  placeholder?: string;
}) {
  const listaId = useId();
  const inicial = opcoes.find((o) => o.id === valorInicial);
  const [valor, setValor] = useState(inicial ? valorInicial : "");
  const [texto, setTexto] = useState(inicial?.nome ?? "");
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const campo = useRef<HTMLInputElement>(null);

  const selecionada = opcoes.find((o) => o.id === valor);
  // Com algo escolhido e o texto igual ao nome, mostra a lista inteira.
  const termo = selecionada && selecionada.nome === texto ? "" : comparavel(texto.trim());
  const filtradas = useMemo(() => {
    const palavras = termo.split(/\s+/).filter(Boolean);
    return opcoes
      .filter((o) => palavras.every((p) => comparavel(`${o.nome} ${o.detalhe ?? ""}`).includes(p)))
      .slice(0, 50);
  }, [opcoes, termo]);
  // A opção "vazia" só aparece sem pesquisa, para o Enter escolher o 1º resultado.
  const itens: OpcaoPesquisavel[] =
    obrigatorio || termo ? filtradas : [{ id: "", nome: vazio }, ...filtradas];

  function escolher(o: OpcaoPesquisavel) {
    campo.current?.setCustomValidity("");
    setValor(o.id);
    setTexto(o.id ? o.nome : "");
    setAberto(false);
  }

  return (
    <div className="relative min-w-0">
      <div className="relative">
        <Search
          size={15}
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
        />
        <input
          ref={campo}
          id={id}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={aberto}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={aberto && itens[ativo] ? `${listaId}-${ativo}` : undefined}
          autoComplete="off"
          value={texto}
          placeholder={placeholder ?? `Pesquisar ${label.toLocaleLowerCase("pt-BR")}…`}
          onFocus={(e) => {
            // Seleciona o nome atual: digitar já substitui a pesquisa.
            e.currentTarget.select();
            setAberto(true);
            setAtivo(0);
          }}
          onBlur={() => {
            setAberto(false);
            // Texto digitado sem escolher: volta ao nome da opção escolhida.
            const atual = opcoes.find((o) => o.id === valor);
            setTexto(atual?.nome ?? "");
          }}
          onChange={(e) => {
            // A escolha anterior só muda quando outra opção é escolhida
            // (ou pelo botão de limpar) — digitar e sair não apaga nada.
            setTexto(e.target.value);
            setAberto(true);
            setAtivo(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setAberto(true);
              setAtivo((a) => Math.min(a + 1, itens.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setAtivo((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && aberto) {
              e.preventDefault();
              if (itens[ativo]) escolher(itens[ativo]);
            } else if (e.key === "Escape") {
              setAberto(false);
            }
          }}
          // Obrigatório: o navegador barra o envio enquanto nada foi escolhido
          // (o texto só fica preenchido com o nome de uma opção escolhida).
          required={obrigatorio}
          onInvalid={(e) => e.currentTarget.setCustomValidity("Escolha uma opção da lista.")}
          onInput={(e) => e.currentTarget.setCustomValidity("")}
          className={`${INPUT_CLASS} pl-9 pr-10`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={valor ? `Limpar ${label}` : `Mostrar opções de ${label}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (valor && !obrigatorio) {
              setValor("");
              setTexto("");
            }
            setAberto((a) => !a);
            campo.current?.focus();
          }}
          className="absolute right-0 top-1/2 flex h-11 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:text-brand"
        >
          {valor && !obrigatorio ? <X size={15} /> : <ChevronDown size={15} />}
        </button>
      </div>
      {/* Campo enviado no formulário (o ID). A obrigatoriedade é conferida no
          campo visível acima e, como sempre, também no servidor. */}
      <input type="hidden" name={name} value={valor} />
      {aberto && (
        <ul
          id={listaId}
          role="listbox"
          aria-label={label}
          className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-xl"
        >
          {itens.map((o, i) => (
            <li
              key={o.id || "vazio"}
              id={`${listaId}-${i}`}
              role="option"
              aria-selected={valor === o.id}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setAtivo(i)}
              onClick={() => escolher(o)}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm ${
                i === ativo ? "bg-brand-soft text-brand" : o.id ? "text-ink" : "text-ink-muted"
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate">{o.nome}</span>
                {o.detalhe && <span className="block truncate text-xs text-ink-muted">{o.detalhe}</span>}
              </span>
              {valor === o.id && <Check size={15} aria-hidden className="shrink-0" />}
            </li>
          ))}
          {!filtradas.length && (
            <li className="px-3 py-2 text-sm text-ink-muted">Nenhum resultado encontrado.</li>
          )}
        </ul>
      )}
    </div>
  );
}
