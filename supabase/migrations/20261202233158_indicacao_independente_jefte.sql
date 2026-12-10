-- Um indicador pode receber comissão em operação conduzida por Plínio ou outro responsável.
-- Não alterar comissões, vínculos ou pagamentos já registrados.
ALTER TABLE public.financeiro_comissoes_financiamento
  DROP CONSTRAINT IF EXISTS financeiro_comissoes_financiamento_check1;
COMMENT ON COLUMN public.financeiro_comissoes_financiamento.indicador_id IS
  'Corretor indicador independente de quem conduziu a operação.';
