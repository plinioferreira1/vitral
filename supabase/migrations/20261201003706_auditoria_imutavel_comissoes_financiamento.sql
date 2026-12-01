-- Migração já aplicada no Supabase; arquivo recuperado para sincronizar o histórico.
-- Versão original: 20261201003706. Não reaplicar manualmente.

create table if not exists public.financeiro_comissoes_financiamento_auditoria (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null,
 registro_id uuid not null,
 processo_id uuid not null,
 tipo text not null check (tipo in ('criado','alterado')),
 usuario_id uuid,
 antes jsonb,
 depois jsonb not null,
 criado_em timestamptz not null default clock_timestamp()
);
create index if not exists financeiro_comissoes_fin_auditoria_tenant_idx
 on public.financeiro_comissoes_financiamento_auditoria(tenant_id,criado_em desc);
alter table public.financeiro_comissoes_financiamento_auditoria enable row level security;
revoke all on public.financeiro_comissoes_financiamento_auditoria from public,anon,authenticated;
grant select on public.financeiro_comissoes_financiamento_auditoria to authenticated;
drop policy if exists "Gestores consultam histórico de comissões" on public.financeiro_comissoes_financiamento_auditoria;
create policy "Gestores consultam histórico de comissões"
on public.financeiro_comissoes_financiamento_auditoria for select to authenticated using (
 exists (select 1 from public.usuarios u
 where u.id=(select auth.uid()) and u.ativo
 and u.tenant_id=financeiro_comissoes_financiamento_auditoria.tenant_id
 and u.nivel_acesso::text in ('diretor','gerente'))
);
create schema if not exists vitral_internal;
revoke all on schema vitral_internal from PUBLIC, anon, authenticated;
create or replace function vitral_internal.auditar_comissao_financiamento()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
 v_antes jsonb;
 v_depois jsonb;
begin
 v_depois=to_jsonb(new) - 'observacoes' - 'criado_em' - 'atualizado_em';
 if TG_OP='UPDATE' then
   v_antes=to_jsonb(old) - 'observacoes' - 'criado_em' - 'atualizado_em';
   if v_antes=v_depois and old.observacoes is not distinct from new.observacoes then
     return new;
   end if;
 end if;
 insert into public.financeiro_comissoes_financiamento_auditoria
 (tenant_id,registro_id,processo_id,tipo,usuario_id,antes,depois)
 values (
   new.tenant_id,new.id,new.processo_id,
   case when TG_OP='INSERT' then 'criado' else 'alterado' end,
   auth.uid(),v_antes,v_depois
 );
 return new;
end $$;
revoke execute on function vitral_internal.auditar_comissao_financiamento() from PUBLIC,anon,authenticated;
drop trigger if exists financeiro_comissoes_financiamento_registrar_auditoria on public.financeiro_comissoes_financiamento;
create trigger financeiro_comissoes_financiamento_registrar_auditoria
after insert or update on public.financeiro_comissoes_financiamento
for each row execute function vitral_internal.auditar_comissao_financiamento();
