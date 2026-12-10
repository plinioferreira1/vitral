-- Modalidade do financiamento (SBPE ou MCMV) no cadastro do processo.
-- A tela de Comissões de Financiamento usa este valor quando a comissão
-- ainda não tem modalidade própria (cálculo automático da CAIXA).
-- Só acréscimo: nenhuma política ou função existente muda.
alter table public.processos
  add column if not exists modalidade_financiamento text
  constraint processos_modalidade_financiamento_lista check (modalidade_financiamento in ('sbpe', 'mcmv'));

comment on column public.processos.modalidade_financiamento is
  'Modalidade do financiamento: sbpe ou mcmv. Usada como padrão no cálculo automático da comissão da CAIXA.';
