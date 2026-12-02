-- Regras de comissão bancária. Registros anteriores mantêm valor manual.
ALTER TABLE public.financeiro_comissoes_financiamento
  ADD COLUMN IF NOT EXISTS modo_calculo text NOT NULL DEFAULT 'manual'
    CHECK (modo_calculo IN ('automatico','manual')),
  ADD COLUMN IF NOT EXISTS modalidade_caixa text
    CHECK (modalidade_caixa IS NULL OR modalidade_caixa IN ('sbpe','mcmv')),
  ADD COLUMN IF NOT EXISTS jefte_percentual numeric(5,2)
    CHECK (jefte_percentual IS NULL OR jefte_percentual BETWEEN 0 AND 100);

-- Limites de repasse calculados sobre a base líquida após 14% da NF.
-- Percentual excepcional do Jefté substitui o padrão de 20% (+25% por captação).
ALTER TABLE public.financeiro_comissoes_financiamento
  DROP CONSTRAINT IF EXISTS financeiro_comissoes_financiamento_check3,
  DROP CONSTRAINT IF EXISTS financeiro_comissoes_financiamento_check4,
  DROP CONSTRAINT IF EXISTS financeiro_comissoes_financiamento_check5;

ALTER TABLE public.financeiro_comissoes_financiamento
  DROP CONSTRAINT IF EXISTS financeiro_comfin_repasse_jefte_liquido,
  DROP CONSTRAINT IF EXISTS financeiro_comfin_repasse_plinio_liquido,
  DROP CONSTRAINT IF EXISTS financeiro_comfin_repasse_indicador_liquido;

ALTER TABLE public.financeiro_comissoes_financiamento
  ADD CONSTRAINT financeiro_comfin_repasse_jefte_liquido
    CHECK (comissao_banco IS NULL OR jefte_pago <= round(
      (comissao_banco - round(comissao_banco * 0.14, 2)) *
      CASE WHEN jefte_conduziu THEN coalesce(jefte_percentual, 20 + CASE WHEN jefte_captou THEN 25 ELSE 0 END) / 100 ELSE 0 END, 2)),
  ADD CONSTRAINT financeiro_comfin_repasse_plinio_liquido
    CHECK (comissao_banco IS NULL OR plinio_pago <= round(
      (comissao_banco - round(comissao_banco * 0.14, 2)) *
      CASE WHEN jefte_conduziu THEN plinio_percentual / 100 ELSE 0 END, 2)),
  ADD CONSTRAINT financeiro_comfin_repasse_indicador_liquido
    CHECK (comissao_banco IS NULL OR indicador_pago <= round(
      (comissao_banco - round(comissao_banco * 0.14, 2)) *
      CASE WHEN indicador_id IS NOT NULL THEN indicacao_percentual / 100 ELSE 0 END, 2));

COMMENT ON COLUMN public.financeiro_comissoes_financiamento.modo_calculo IS
  'manual preserva valores existentes; automatico calcula sobre valor financiado conforme banco e modalidade.';
COMMENT ON COLUMN public.financeiro_comissoes_financiamento.modalidade_caixa IS
  'SBPE ou Minha Casa Minha Vida, para calcular comissao da CAIXA.';

COMMENT ON COLUMN public.financeiro_comissoes_financiamento.jefte_percentual IS
  'Percentual excepcional total do Jefté, sobre a base líquida, substitui 20% + 25% quando informado.';
