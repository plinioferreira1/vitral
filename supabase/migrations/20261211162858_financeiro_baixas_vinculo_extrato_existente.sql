-- Conciliação: uma baixa que já existia (pagamento lançado à mão) pode ser ligada a uma
-- linha do extrato. "Desfazer" não pode apagar essa baixa: só desliga e devolve a data e a
-- conta que ela tinha antes. Baixas criadas pela própria conciliação continuam sendo apagadas.
alter table public.financeiro_baixas
  add column if not exists extrato_vinculo_existente boolean not null default false,
  add column if not exists extrato_data_anterior date,
  add column if not exists extrato_conta_anterior uuid references public.financeiro_contas_bancarias(id) on delete set null;

comment on column public.financeiro_baixas.extrato_vinculo_existente is
  'true quando a baixa já existia e só foi ligada ao extrato; Desfazer desliga em vez de apagar.';

-- Baixas já ligadas ao extrato que não nasceram da conciliação (lançadas antes, ligadas depois).
update public.financeiro_baixas
   set extrato_vinculo_existente = true
 where extrato_linha_id is not null
   and coalesce(observacoes, '') not like 'Conciliado com o extrato%';
