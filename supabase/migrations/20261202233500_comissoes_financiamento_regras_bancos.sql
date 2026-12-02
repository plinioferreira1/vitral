-- Regras de comissão bancária. Registros anteriores mantêm valor manual.
ALTER TABLE public.financeiro_comissoes_financiamento
  ADD COLUMN IF NOT EXISTS modo_calculo text NOT NULL DEFAULT 'manual'
    CHECK (modo_calculo IN ('automatico','manual')),
  ADD COLUMN IF NOT EXISTS modalidade_caixa text
    CHECK (modalidade_caixa IS NULL OR modalidade_caixa IN ('sbpe','mcmv'));

COMMENT ON COLUMN public.financeiro_comissoes_financiamento.modo_calculo IS
  'manual preserva valores existentes; automatico calcula sobre valor financiado conforme banco e modalidade.';
COMMENT ON COLUMN public.financeiro_comissoes_financiamento.modalidade_caixa IS
  'SBPE ou Minha Casa Minha Vida, para calcular comissao da CAIXA.';
