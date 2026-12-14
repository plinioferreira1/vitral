-- Cadastro manual de anúncios de locação e acompanhamento semanal.
-- Tabelas novas; não altera contratos, rescisões ou financeiro.
create table public.locacao_anuncios (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  imovel text not null check (char_length(btrim(imovel)) between 1 and 240),
  proprietario text not null check (char_length(btrim(proprietario)) between 1 and 160),
  publicado_em date not null default current_date,
  valor_centavos bigint check (valor_centavos is null or valor_centavos between 0 and 100000000000),
  portais text not null default '' check (char_length(portais) <= 1000),
  status text not null default 'ativo' check (status in ('ativo','pausado','locado')),
  observacoes text not null default '' check (char_length(observacoes) <= 4000),
  criado_por uuid not null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (tenant_id,id)
);
create index locacao_anuncios_tenant_status_idx on public.locacao_anuncios(tenant_id,status,publicado_em desc);
create table public.locacao_anuncios_semanas (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  anuncio_id uuid not null,
  semana_inicio date not null check (extract(isodow from semana_inicio)=1),
  visualizacoes integer check (visualizacoes is null or visualizacoes between 0 and 10000000),
  contatos integer not null check (contatos between 0 and 10000000),
  visitas_agendadas integer not null check (visitas_agendadas between 0 and 10000000),
  visitas_realizadas integer not null check (visitas_realizadas between 0 and 10000000),
  propostas integer not null check (propostas between 0 and 10000000),
  percepcoes text not null default '' check (char_length(percepcoes)<=4000),
  proximos_passos text not null default '' check (char_length(proximos_passos)<=4000),
  feedback_enviado_em timestamptz,
  criado_por uuid not null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint locacao_anuncios_semanas_anuncio_fkey foreign key (tenant_id, anuncio_id) references public.locacao_anuncios(tenant_id,id),
  unique (tenant_id,anuncio_id,semana_inicio)
);
create index locacao_anuncios_semanas_tenant_semana_idx on public.locacao_anuncios_semanas(tenant_id,semana_inicio);
alter table public.locacao_anuncios enable row level security;
alter table public.locacao_anuncios_semanas enable row level security;
revoke all on public.locacao_anuncios, public.locacao_anuncios_semanas from public, anon, authenticated;
grant select, insert on public.locacao_anuncios, public.locacao_anuncios_semanas to authenticated;
grant update (imovel,proprietario,publicado_em,valor_centavos,portais,status,observacoes,atualizado_em) on public.locacao_anuncios to authenticated;
grant update (visualizacoes,contatos,visitas_agendadas,visitas_realizadas,propostas,percepcoes,proximos_passos,feedback_enviado_em,atualizado_em) on public.locacao_anuncios_semanas to authenticated;
create policy locacao_anuncios_leitura on public.locacao_anuncios for select to authenticated using (tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao'::public.categoria_processo)));
create policy locacao_anuncios_insercao on public.locacao_anuncios for insert to authenticated with check (tenant_id=(select public.auth_tenant_id()) and criado_por=(select auth.uid()) and (select public.usuario_tem_categoria('locacao'::public.categoria_processo)) and (select public.usuario_pode_editar()));
create policy locacao_anuncios_atualizacao on public.locacao_anuncios for update to authenticated using (tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao'::public.categoria_processo)) and (select public.usuario_pode_editar())) with check (tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao'::public.categoria_processo)) and (select public.usuario_pode_editar()));
create policy locacao_anuncios_semanas_leitura on public.locacao_anuncios_semanas for select to authenticated using (tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao'::public.categoria_processo)));
create policy locacao_anuncios_semanas_insercao on public.locacao_anuncios_semanas for insert to authenticated with check (tenant_id=(select public.auth_tenant_id()) and criado_por=(select auth.uid()) and (select public.usuario_tem_categoria('locacao'::public.categoria_processo)) and (select public.usuario_pode_editar()));
create policy locacao_anuncios_semanas_atualizacao on public.locacao_anuncios_semanas for update to authenticated using (tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao'::public.categoria_processo)) and (select public.usuario_pode_editar())) with check (tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao'::public.categoria_processo)) and (select public.usuario_pode_editar()));
