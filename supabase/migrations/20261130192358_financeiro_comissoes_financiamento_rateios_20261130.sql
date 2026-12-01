-- Migração já aplicada no Supabase; arquivo recuperado para sincronizar o histórico.
-- Versão original: 20261130192358. Não reaplicar manualmente.

create table if not exists public.financeiro_comissoes_financiamento (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null,
 processo_id uuid not null references public.processos(id) on delete restrict,
 contrato_gerado_em date,
 mes_previsao date generated always as (
   case when contrato_gerado_em is null then null else (date_trunc('month', contrato_gerado_em::timestamp) + interval '1 month')::date end
 ) stored,
 comissao_banco numeric(14,2) check (comissao_banco>=0),
 jefte_conduziu boolean not null default false,
 jefte_captou boolean not null default false,
 indicador_id uuid references public.corretores(id) on delete set null,
 plinio_percentual numeric(5,2) not null default 10 check (plinio_percentual between 0 and 100),
 indicacao_percentual numeric(5,2) not null default 20 check (indicacao_percentual between 0 and 100),
 banco_recebido numeric(14,2) not null default 0 check (banco_recebido>=0),
 banco_recebido_em date,
 jefte_pago numeric(14,2) not null default 0 check (jefte_pago>=0),
 jefte_pago_em date,
 plinio_pago numeric(14,2) not null default 0 check (plinio_pago>=0),
 plinio_pago_em date,
 indicador_pago numeric(14,2) not null default 0 check (indicador_pago>=0),
 indicador_pago_em date,
 observacoes text,
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now(),
 unique (tenant_id,processo_id),
 check(not jefte_captou or jefte_conduziu),
 check(indicador_id is null or jefte_conduziu),
 check(comissao_banco is null or banco_recebido<=comissao_banco),
 check(comissao_banco is null or
   jefte_pago<=round(comissao_banco*(case when jefte_conduziu then 0.20 else 0 end + case when jefte_captou then 0.25 else 0 end),2)),
 check(comissao_banco is null or plinio_pago<=round(comissao_banco*(case when jefte_conduziu then plinio_percentual/100 else 0 end),2)),
 check(comissao_banco is null or indicador_pago<=round(comissao_banco*(case when indicador_id is not null then indicacao_percentual/100 else 0 end),2))
);
create index if not exists financeiro_comfin_tenant_idx on public.financeiro_comissoes_financiamento(tenant_id,mes_previsao);
alter table public.financeiro_comissoes_financiamento enable row level security;
revoke all on public.financeiro_comissoes_financiamento from public,anon;
grant select,insert,update on public.financeiro_comissoes_financiamento to authenticated;
drop policy if exists "Gestores veem comissoes financiamento" on public.financeiro_comissoes_financiamento;
create policy "Gestores veem comissoes financiamento" on public.financeiro_comissoes_financiamento
for select to authenticated using (
 exists (select 1 from public.usuarios u where u.id=(select auth.uid()) and u.ativo and u.tenant_id=financeiro_comissoes_financiamento.tenant_id and u.nivel_acesso::text in ('diretor','gerente'))
);
drop policy if exists "Gestores criam comissoes financiamento" on public.financeiro_comissoes_financiamento;
create policy "Gestores criam comissoes financiamento" on public.financeiro_comissoes_financiamento
for insert to authenticated with check (
 exists (select 1 from public.usuarios u where u.id=(select auth.uid()) and u.ativo and u.tenant_id=financeiro_comissoes_financiamento.tenant_id and u.nivel_acesso::text in ('diretor','gerente'))
 and exists (select 1 from public.processos p where p.id=processo_id and p.tenant_id=financeiro_comissoes_financiamento.tenant_id and p.categoria='financiamento')
);
drop policy if exists "Gestores atualizam comissoes financiamento" on public.financeiro_comissoes_financiamento;
create policy "Gestores atualizam comissoes financiamento" on public.financeiro_comissoes_financiamento
for update to authenticated using (
 exists (select 1 from public.usuarios u where u.id=(select auth.uid()) and u.ativo and u.tenant_id=financeiro_comissoes_financiamento.tenant_id and u.nivel_acesso::text in ('diretor','gerente'))
) with check (
 exists (select 1 from public.usuarios u where u.id=(select auth.uid()) and u.ativo and u.tenant_id=financeiro_comissoes_financiamento.tenant_id and u.nivel_acesso::text in ('diretor','gerente'))
 and exists (select 1 from public.processos p where p.id=processo_id and p.tenant_id=financeiro_comissoes_financiamento.tenant_id and p.categoria='financiamento')
);
