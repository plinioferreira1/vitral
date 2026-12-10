-- Participação própria de Plínio sem depender de condução do Jefté.
-- Padrão false preserva regras dos registros existentes.
ALTER TABLE public.financeiro_comissoes_financiamento
  ADD COLUMN IF NOT EXISTS plinio_direto boolean NOT NULL DEFAULT false;

ALTER TABLE public.financeiro_comissoes_financiamento
  DROP CONSTRAINT IF EXISTS financeiro_comfin_repasse_plinio_liquido;

ALTER TABLE public.financeiro_comissoes_financiamento
  ADD CONSTRAINT financeiro_comfin_repasse_plinio_liquido
  CHECK (comissao_banco IS NULL OR plinio_pago <= round(
    (comissao_banco - round(comissao_banco * 0.14, 2)) *
    CASE WHEN jefte_conduziu OR plinio_direto THEN plinio_percentual / 100 ELSE 0 END, 2));

COMMENT ON COLUMN public.financeiro_comissoes_financiamento.plinio_direto IS
  'Participação direta do Plínio em negócio próprio, mesmo sem condução do Jefté.';
