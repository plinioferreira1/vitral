-- Migração já aplicada no Supabase; arquivo recuperado para sincronizar o histórico.
-- Versão original: 20261201005948. Não reaplicar manualmente.

alter table public.demandas_recorrencias
  drop constraint if exists demandas_recorrencias_periodicidade_check;
alter table public.demandas_recorrencias
  add constraint demandas_recorrencias_periodicidade_check
  check (periodicidade = any (array['diaria','semanal','mensal','mensal_primeiro_dia_util']));
