"use client";

import { useState } from "react";
import { BotaoEnviar } from "@/components/botao-enviar";
import {
  calcularRateioFinanciamento, calcularComissaoAutomatica,
  formatarMoedaBR, interpretarPercentualBR, identificarBancoComissao,
  decimalParaFormulario, DESCONTO_NF_PERCENTUAL,
  type ModoCalculoComissao, type ModalidadeCaixa,
} from "@/lib/comissoes-financiamento-calculo";
import { CampoMoedaBR } from "./campo-moeda-br";
import { SeletorIndicador, type OpcaoIndicador } from "./seletor-indicador";
import { salvarComissaoFinanciamento } from "./actions";

const campo = "mt-1 block min-h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm text-ink";
const rotulo = "text-xs font-semibold text-ink-muted";

type Configuracao = {
  contrato_gerado_em: string | null;
  modo_calculo: ModoCalculoComissao;
  modalidade_caixa: ModalidadeCaixa;
  comissao_banco: number | null;
  jefte_conduziu: boolean;
  jefte_captou: boolean;
  jefte_percentual?: number | null;
  plinio_direto?: boolean;
  indicador_id: string | null;
  plinio_percentual: number;
  indicacao_percentual: number;
  observacoes: string | null;
};

export function FormularioRateio({ processoId, inicial, corretores, bancoNome, valorFinanciado }: {
  processoId: string;
  inicial: Configuracao;
  corretores: OpcaoIndicador[];
  bancoNome: string | null;
  valorFinanciado: number | null;
}) {
  const banco = identificarBancoComissao(bancoNome);
  const [modo, setModo] = useState<ModoCalculoComissao>(inicial.modo_calculo ?? "automatico");
  const [modalidade, setModalidade] = useState<ModalidadeCaixa>(inicial.modalidade_caixa ?? null);
  const [valorManual, setValorManual] = useState<number | null>(inicial.comissao_banco);
  const sugerido = calcularComissaoAutomatica(bancoNome, valorFinanciado, modalidade);
  const valor = modo === "automatico" ? sugerido : valorManual;
  const [conduziu, setConduziu] = useState(inicial.jefte_conduziu);
  const [captou, setCaptou] = useState(inicial.jefte_captou);
  const [plinioDireto, setPlinioDireto] = useState(inicial.plinio_direto ?? false);
  const [percentualJefte, setPercentualJefte] = useState(inicial.jefte_percentual === null || inicial.jefte_percentual === undefined ? "" : String(inicial.jefte_percentual));
  const [indicador, setIndicador] = useState<string | null>(inicial.indicador_id);
  const [plinio, setPlinio] = useState(String(inicial.plinio_percentual));
  const [indicacao, setIndicacao] = useState(String(inicial.indicacao_percentual));
  const percentualJe = percentualJefte.trim() === "" ? null : interpretarPercentualBR(percentualJefte);
  const percentualJefteInvalido = percentualJefte.trim() !== "" && percentualJe === null;
  const percentualPlinio = interpretarPercentualBR(plinio);
  const percentualIndicacao = interpretarPercentualBR(indicacao);
  const taxaInvalida = percentualPlinio === null || percentualIndicacao === null || percentualJefteInvalido;
  const calculo = calcularRateioFinanciamento({
    comissao_banco: valor,
    jefte_conduziu: conduziu,
    jefte_captou: captou,
    jefte_percentual: percentualJe,
    plinio_direto: plinioDireto,
    indicador_id: indicador,
    plinio_percentual: percentualPlinio ?? 0,
    indicacao_percentual: percentualIndicacao ?? 0,
  });
  const rateioInvalido = calculo.percentual > 100 || (modo === "automatico" && valor === null);
  return (
    <form action={salvarComissaoFinanciamento} className="space-y-3 rounded-xl border border-border bg-background p-4">
      <input type="hidden" name="processo_id" value={processoId} />
      <h3 className="text-sm font-bold text-ink">1. Configurar comissão e rateio</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={rotulo}>Forma de cálculo
          <select name="modo_calculo" value={modo} onChange={e => {
            const proximo = e.target.value as ModoCalculoComissao;
            if (proximo === "manual" && modo === "automatico") setValorManual(valor);
            setModo(proximo);
          }} className={campo}>
            <option value="automatico">Automático · regra do banco</option>
            <option value="manual">Manual · valor informado</option>
          </select>
        </label>
        {banco === "caixa" && (
          <label className={rotulo}>Modalidade CAIXA
            <select name="modalidade_caixa" value={modalidade ?? ""} onChange={e => setModalidade(e.target.value === "sbpe" || e.target.value === "mcmv" ? e.target.value : null)} className={campo}>
              <option value="">Selecione a modalidade</option>
              <option value="sbpe">SBPE · 0,8%</option>
              <option value="mcmv">Minha Casa Minha Vida · 0,8% (limite R$ 2.000,00)</option>
            </select>
          </label>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={rotulo}>
          Contrato gerado em
          <input type="date" lang="pt-BR" name="contrato_gerado_em" defaultValue={inicial.contrato_gerado_em ?? ""} className={campo} />
        </label>
        {modo === "manual"
          ? <CampoMoedaBR key="manual" nome="comissao_banco" titulo="Comissão do banco (R$) · editável" valorInicial={valorManual} aoAlterar={setValorManual} />
          : <div className={rotulo}>
              <span>Comissão do banco (R$) · automática</span>
              <input type="hidden" name="comissao_banco" value={decimalParaFormulario(valor)} />
              <div className={campo + " flex items-center"} aria-live="polite">
                {valor === null ? "Selecione a modalidade ou informe manualmente" : formatarMoedaBR(valor)}
              </div>
            </div>
        }
        <SeletorIndicador corretores={corretores} atual={inicial.indicador_id} aoAlterar={setIndicador} />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex min-h-10 items-center gap-2">
          <input type="checkbox" name="jefte_conduziu" checked={conduziu} onChange={e => {
            setConduziu(e.target.checked);
            if (!e.target.checked) setCaptou(false);
          }} />
          Jefté conduziu · 20% (padrão)
        </label>
        <label className="flex min-h-10 items-center gap-2">
          <input type="checkbox" name="jefte_captou" checked={captou} disabled={!conduziu}
            onChange={e => setCaptou(e.target.checked)} />
          Jefté fez captação ativa · +25%
        </label>
      </div>
      <label className="flex min-h-10 items-center gap-2 text-sm">
        <input type="checkbox" name="plinio_direto" checked={plinioDireto} onChange={e => setPlinioDireto(e.target.checked)} />
        Plínio conduziu / participa diretamente (sem exigir Jefté)
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={rotulo}>
          Jefté (%) · excepcional
          <input type="text" inputMode="decimal" name="jefte_percentual" value={percentualJefte}
            placeholder={captou ? "Padrão: 45%" : "Padrão: 20%"}
            disabled={!conduziu}
            onChange={e => setPercentualJefte(e.target.value)}
            aria-invalid={percentualJefteInvalido}
            className={campo} />
          <span className="mt-1 block text-[11px] font-normal text-ink-muted">
            Vazio = regra padrão. A exceção vale somente para esta operação.
          </span>
          <button type="button" disabled={!conduziu} onClick={() => setPercentualJefte("50")}
            className="mt-1 min-h-9 rounded-md px-2 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-40">
            Aplicar 50% nesta operação
          </button>
        </label>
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
      {!conduziu && !plinioDireto && Number(percentualPlinio ?? 0) > 0 && (
        <p className="text-xs text-amber-800">
          Para calcular a participação do Plínio sem Jefté, marque “Plínio conduziu / participa diretamente”.
        </p>
      )}
      {calculo.percentual > 100 && <p role="alert" className="text-xs text-rose-700">
        O rateio soma {calculo.percentual.toLocaleString("pt-BR")}% e não pode ultrapassar 100%.
      </p>}
      <div className="grid gap-2 rounded-lg border border-border bg-surface p-3 text-xs sm:grid-cols-3" aria-live="polite">
        <span>Comissão bruta: <strong className="text-ink">{formatarMoedaBR(calculo.bruto)}</strong></span>
        <span>Desconto NF Sacra ({DESCONTO_NF_PERCENTUAL}%): <strong className="text-rose-700">− {formatarMoedaBR(calculo.descontoNf)}</strong></span>
        <span>Base líquida para rateio: <strong className="text-ink">{formatarMoedaBR(calculo.liquido)}</strong></span>
      </div>
      <div className="flex flex-wrap gap-4 rounded-lg border border-border bg-surface p-3 text-xs text-ink-muted" aria-live="polite">
        <span>Jefté: <strong className="text-ink">{formatarMoedaBR(calculo.je)}</strong></span>
        <span>Plínio: <strong className="text-ink">{formatarMoedaBR(calculo.pl)}</strong></span>
        <span>Indicador: <strong className="text-ink">{formatarMoedaBR(calculo.ind)}</strong></span>
        <span>Sacra: <strong className="text-ink">{formatarMoedaBR(calculo.sacra)}</strong></span>
      </div>
      <p className="text-xs text-ink-muted">
        O indicador pode receber sua participação mesmo que Jefté não tenha conduzido a operação. Os valores previstos são calculados automaticamente; o pagamento é registrado separadamente.
      </p>
      <p className="text-xs text-ink-muted">
        {banco === "itau" ? "Itaú: 1% do valor financiado." : banco === "caixa" ? "CAIXA: SBPE 0,8%; Minha Casa Minha Vida 0,8%, limitado a R$ 2.000,00." : "Banco sem regra automática: selecione cálculo manual."}
        {" "}Os 14% da NF são descontados antes de calcular os repasses. Prévia — nada é registrado antes de salvar.
      </p>
      {modo === "automatico" && valor === null && <p role="alert" className="text-xs text-amber-800">
        Não foi possível apurar automaticamente. Confira o valor financiado e, se for CAIXA, a modalidade; ou use cálculo manual.
      </p>}
      <BotaoEnviar disabled={taxaInvalida || rateioInvalido} className="min-h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50" textoEnviando="Salvando…">Salvar rateio</BotaoEnviar>
    </form>
  );
}
