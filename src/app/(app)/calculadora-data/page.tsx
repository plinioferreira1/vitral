"use client";

import { PainelDetalheV08 } from "@/components/detalhe-v08";

import { hojeISO } from "@/lib/data-br";
import { INPUT_CLASS } from "@/components/ui/styles";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";

import { useState, useMemo } from "react";
import { addYears, addMonths, addDays, format, isWeekend } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function CalculadoraDataPage() {
  const [dataInicial, setDataInicial] = useState(hojeISO);
  const [operacao, setOperacao] = useState<"somar" | "subtrair">("somar");
  const [dias, setDias] = useState("");
  const [meses, setMeses] = useState("");
  const [anos, setAnos] = useState("");

  const resultado = useMemo(() => {
    if (!dataInicial) return null;

    const nDias = Number(dias) || 0;
    const nMeses = Number(meses) || 0;
    const nAnos = Number(anos) || 0;
    if (nDias === 0 && nMeses === 0 && nAnos === 0) return null;

    const sinal = operacao === "somar" ? 1 : -1;

    // Segue a mesma ordem de qualquer calculadora de data: primeiro os
    // anos, depois os meses, por último os dias — cada etapa já ajusta
    // sozinha pro último dia do mês quando ele não existe (ex: 31 de
    // janeiro + 1 mês vira o último dia de fevereiro).
    const [ano, mes, dia] = dataInicial.split("-").map(Number);
    let data = new Date(ano, mes - 1, dia);
    data = addYears(data, sinal * nAnos);
    data = addMonths(data, sinal * nMeses);
    data = addDays(data, sinal * nDias);

    return data;
  }, [dataInicial, operacao, dias, meses, anos]);

  const campoClasse = INPUT_CLASS;

  return (
    <div className="w-full min-w-0 space-y-4">
      <CabecalhoPagina destaque titulo="Cálculo de datas" descricao="Some ou subtraia dias, meses e anos de uma data — pra calcular prazos, vencimentos e cronogramas rapidinho." />

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
      <PainelDetalheV08 titulo="Data e intervalo" tom="marca">
      <div className="v08-form space-y-4">
        <div>
          <label htmlFor="data-inicial" className="mb-1 block text-xs font-medium text-ink-muted">Data inicial</label>
          <input
            type="date"
            id="data-inicial"
            value={dataInicial}
            onChange={(e) => setDataInicial(e.target.value)}
            className={campoClasse}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">Operação</label>
          <div className="flex flex-wrap gap-1 rounded-lg bg-background p-1 text-sm w-fit">
            <button
              type="button"
              onClick={() => setOperacao("somar")}
              className={`min-h-11 rounded-md px-4 py-1.5 font-medium transition ${
                operacao === "somar" ? "bg-surface text-ink shadow-sm" : "text-ink-muted"
              }`}
            >
              Somar
            </button>
            <button
              type="button"
              onClick={() => setOperacao("subtrair")}
              className={`min-h-11 rounded-md px-4 py-1.5 font-medium transition ${
                operacao === "subtrair" ? "bg-surface text-ink shadow-sm" : "text-ink-muted"
              }`}
            >
              Subtrair
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="prazo-dias" className="mb-1 block text-xs font-medium text-ink-muted">Dias</label>
            <input
              type="number"
              min={0}
              id="prazo-dias"
              value={dias}
              onChange={(e) => setDias(e.target.value)}
              placeholder="0"
              className={campoClasse}
            />
          </div>
          <div>
            <label htmlFor="prazo-meses" className="mb-1 block text-xs font-medium text-ink-muted">Meses</label>
            <input
              type="number"
              min={0}
              id="prazo-meses"
              value={meses}
              onChange={(e) => setMeses(e.target.value)}
              placeholder="0"
              className={campoClasse}
            />
          </div>
          <div>
            <label htmlFor="prazo-anos" className="mb-1 block text-xs font-medium text-ink-muted">Anos</label>
            <input
              type="number"
              min={0}
              id="prazo-anos"
              value={anos}
              onChange={(e) => setAnos(e.target.value)}
              placeholder="0"
              className={campoClasse}
            />
          </div>
        </div>
      </div>
      </PainelDetalheV08>

      <PainelDetalheV08 titulo="Resultado" tom="verde">
        {!resultado ? (
          <p className="text-sm text-ink-muted">Informe uma quantidade de dias, meses ou anos.</p>
        ) : (
          <>
            <p className="break-words rounded-xl bg-emerald-50/70 p-4 text-3xl font-bold tabular-nums text-emerald-900">
              {format(resultado, "dd/MM/yyyy")}
            </p>
            <div className="mt-3 space-y-1 text-sm text-ink-muted">
              <p>
                Dia da semana:{" "}
                <span className="font-medium text-ink">
                  {format(resultado, "EEEE", { locale: ptBR })}
                </span>
              </p>
              <p>
                Cai em fim de semana:{" "}
                <span className="font-medium text-ink">
                  {isWeekend(resultado) ? "Sim" : "Não"}
                </span>
              </p>
            </div>
          </>
        )}
      </PainelDetalheV08>
      </div>
    </div>
  );
}
