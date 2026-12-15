-- Fichas de captação para administração: leitores são gestores do mesmo tenant.
create table public.fichas_cadastrais_proprietarios (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  status text not null default 'rascunho' check (status in ('rascunho','recebida')),
  segredo_hash text not null check (length(segredo_hash) = 64),
  ip_criacao_hash text not null check (length(ip_criacao_hash) = 64),
  proprietario_nome text,
  imovel_referencia text,
  dados jsonb not null default '{}'::jsonb check (jsonb_typeof(dados) = 'object'),
  documentos jsonb not null default '[]'::jsonb check (jsonb_typeof(documentos) = 'array' and jsonb_array_length(documentos) <= 5),
  assinatura_imagem text,
  declaracao text,
  criado_em timestamptz not null default now(),
  recebido_em timestamptz,
  constraint ficha_proprietario_recebida_valida check (
    (status = 'rascunho' and recebido_em is null and assinatura_imagem is null and dados = '{}'::jsonb)
    or
    (status = 'recebida' and recebido_em is not null and proprietario_nome is not null and imovel_referencia is not null and assinatura_imagem is not null and declaracao is not null)
  )
);
create index fichas_prop_tenant_data_idx on public.fichas_cadastrais_proprietarios(tenant_id, recebido_em desc) where status = 'recebida';
create index fichas_prop_ip_idx on public.fichas_cadastrais_proprietarios(tenant_id, ip_criacao_hash, criado_em desc);
alter table public.fichas_cadastrais_proprietarios enable row level security;
revoke all on public.fichas_cadastrais_proprietarios from anon, authenticated;
-- A sessão autenticada nunca lê segredo nem hash de conexão.
grant select (id, tenant_id, status, proprietario_nome, imovel_referencia, dados, documentos, assinatura_imagem, declaracao, criado_em, recebido_em) on public.fichas_cadastrais_proprietarios to authenticated;
grant all on public.fichas_cadastrais_proprietarios to service_role;
create policy "fichas proprietarios - leitura gestao" on public.fichas_cadastrais_proprietarios
  for select to authenticated using (status = 'recebida' and tenant_id = (select public.auth_tenant_id()) and (select public.usuario_eh_gestor()));
-- Bucket isolado e privado; não há policy de leitura ou escrita para anon/authenticated.
-- O servidor só emite autorização de upload por objeto e de download após conferir a ficha e o gestor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fichas-proprietarios','fichas-proprietarios',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp']);
