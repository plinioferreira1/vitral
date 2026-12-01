-- Migração já aplicada no Supabase; arquivo recuperado para sincronizar o histórico.
-- Versão original: 20261201004117. Não reaplicar manualmente.

create table if not exists public.debitos_disparos_automaticos(
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null,
 competencia date not null,
 administradora_id uuid not null references public.condominio_administradoras(id) on delete restrict,
 destinatario text not null,
 rodada smallint not null check (rodada in (15,25)),
 status text not null default 'reservado' check (status in ('reservado','enviado','falha')),
 solicitacao_id uuid references public.debitos_solicitacoes(id) on delete set null,
 erro text,
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now(),
 constraint debitos_disparos_auto_unico unique(tenant_id,competencia,administradora_id,destinatario,rodada)
);
create index if not exists debitos_disparos_auto_tenant_idx on public.debitos_disparos_automaticos(tenant_id,competencia desc);
alter table public.debitos_disparos_automaticos enable row level security;
revoke all on public.debitos_disparos_automaticos from public,anon,authenticated;
grant select on public.debitos_disparos_automaticos to authenticated;
drop policy if exists "Gestores veem disparos automaticos" on public.debitos_disparos_automaticos;
create policy "Gestores veem disparos automaticos" on public.debitos_disparos_automaticos
for select to authenticated using(
 exists(select 1 from public.usuarios u where u.id=(select auth.uid()) and u.ativo and u.tenant_id=debitos_disparos_automaticos.tenant_id and u.nivel_acesso::text in ('gerente','diretor'))
);
