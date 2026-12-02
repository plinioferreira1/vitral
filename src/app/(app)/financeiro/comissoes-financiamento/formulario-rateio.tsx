"use client";

import { useState } from "react";
import { BotaoEnviar } from "@/components/botao-enviar";
import { calcularRateioFinanciamento, formatarMoedaBR, interpretarPercentualBR } from "@/lib/comissoes-financiamento-calculo";
import { CampoMoedaBR } from "./campo-moeda-br";
import { SeletorIndicador, type OpcaoIndicador } from "./seletor-indicador";
import { salvarComissaoFinanciamento } from "./actions";

const campo = "mt-1 block min-h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm text-ink";
const rotulo = "text-xs font-semibold text-ink-muted";

type Configuracao = {
  contrato_gerado_em: string | null;
  comissao_banco: number | null;
  jefte_conduziu: boolean;
  jefte_captou: boolean;
  indicador_id: string | null;
  plinio_percentual: number;
  indicacao_percentual: number;
  observacoes: string | null;
};

export function FormularioRateio({ processoId, inicial, corretores }: {
  processoId: string;
  inicial: Configuracao;
  corretores: OpcaoIndicador[];
}) {
  const [valor, setValor] = useState<number | null>(inicial.comissao_banco);
  const [conduziu, setConduziu] = useState(inicial.jefte_conduziu);
  const [captou, setCaptou] = useState(inicial.jefte_captou);
  const [indicador, setIndicador] = useState<string | null>(inicial.indicador_id);
  const [plinio, setPlinio] = useState(String(inicial.plinio_percentual));
  const [indicacao, setIndicacao] = useState(String(inicial.indicacao_percentual));
  const percentualPlinio = interpretarPercentualBR(plinio);
  const percentualIndicacao = interpretarPercentualBR(indicacao);
  const taxaInvalida = percentualPlinio === null || percentualIndicacao === null;
  const calculo = calcularRateioFinanciamento({
    comissao_banco: valor,
    jefte_conduziu: conduziu,
    jefte_captou: captou,
    indicador_id: indicador,
    plinio_percentual: percentualPlinio ?? 0,
    indicacao_percentual: percentualIndicacao ?? 0,
  });
  const rateioInvalido = calculo.percentual > 100 || (indicador !== null && !conduziu);
  return (
    <form action={salvarComissaoFinanciamento} className="space-y-3 rounded-xl border border-border bg-background p-4">
      <input type="hidden" name="processo_id" value={processoId} />
      <h3 className="text-sm font-bold text-ink">1. Configurar comissão e rateio</h3>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={rotulo}>
          Contrato gerado em
          <input type="date" lang="pt-BR" name="contrato_gerado_em" defaultValue={inicial.contrato_gerado_em ?? ""} className={campo} />
        </label>
        <CampoMoedaBR nome="comissao_banco" titulo="Comissão do banco (R$)" valorInicial={inicial.comissao_banco} aoAlterar={setValor} />
        <SeletorIndicador corretores={corretores} atual={inicial.indicador_id} aoAlterar={setIndicador} />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex min-h-10 items-center gap-2">
          <input type="checkbox" name="jefte_conduziu" checked={conduziu} onChange={e => {
            setConduziu(e.target.checked);
            if (!e.target.checked) setCaptou(false);
          }} />
          Jefté conduziu · 20%
        </label>
        <label className="flex min-h-10 items-center gap-2">
          <input type="checkbox" name="jefte_captou" checked={captou} disabled={!conduziu}
            onChange={e => setCaptou(e.target.checked)} />
          Jefté fez captação ativa · +25%
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={rotulo}>
          Plínio (%)
          <input type="text" inputMode="decimal" name="plinio_percentual" value={plinio}
            onChange={e => setPlinio(e.target.value)} aria-invalid={percentualPlinio === null}
            className={campo} />
        </label>
        <label className={rotulo}>
          Indicação (%)
          <input type="text" inputMode="decimal" name="indicacao_percentual" value={indicacao}
            onChange={e => setIndicacao(e.target.value)} aria-invalid={percentualIndicacao === null}
            className={campo} />
        </label>
        <label className={rotulo}>
          Observações
          <input name="observacoes" defaultValue={inicial.observacoes ?? ""} className={campo} placeholder="Ex.: data informada pela Caixa" />
        </label>
      </div>
      {!conduziu && Number(percentualPlinio ?? 0) > 0 && (
        <p className="text-xs text-amber-800">
          Os {plinio}% do Plínio só entram no rateio quando "Jefté conduziu" estiver marcado, conforme a regra atual.
        </p>
      )}
      {indicador && !conduziu && (
        <p role="alert" className="text-xs text-rose-700">Para atribuir comissão ao indicador, marque "Jefté conduziu".</p>
      )}
      {calculo.percentual > 100 && <p role="alert" className="text-xs text-rose-700">
        O rateio soma {calculo.percentual.toLocaleString("pt-BR")}% e não pode ultrapassar 100%.
      </p>}
      <div className="flex flex-wrap gap-4 rounded-lg border border-border bg-surface p-3 text-xs text-ink-muted" aria-live="polite">
        <span>Jefté: <strong className="text-ink">{formatarMoedaBR(calculo.je)}</strong></span>
        <span>Plínio: <strong className="text-ink">{formatarMoedaBR(calculo.pl)}</strong></span>
        <span>Indicador: <strong className="text-ink">{formatarMoedaBR(calculo.ind)}</strong></span>
        <span>Sacra: <strong className="text-ink">{formatarMoedaBR(calculo.sacra)}</strong></span>
      </div>
      <p className="text-xs text-ink-muted">Prévia automática. Os valores só são gravados ao salvar.</p>
      <BotaoEnviar disabled={taxaInvalida || rateioInvalido} className="min-h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50" textoEnviando="Salvando…">Salvar rateio</BotaoEnviar>
    </form>
  );
}
