-- Comunicados por e-mail da Locação (e-mail em massa para inquilinos e
-- proprietários). Somente acréscimos: nenhuma tabela, função ou política
-- existente é alterada.
--
-- Só a gestão (diretor/gerente) lê. Toda gravação é feita pelo servidor com
-- a chave de serviço, depois de conferir a gestão: o usuário logado não
-- insere nem altera nada aqui, então o histórico de quem recebeu o quê não
-- pode ser mexido pela tela. Anexos ficam no bucket privado
-- `locacao-comunicados`, sem políticas de storage.

create table if not exists public.locacao_comunicados (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  assunto text not null check (length(btrim(assunto)) between 1 and 150),
  mensagem text not null check (length(btrim(mensagem)) between 1 and 10000),
  publico text not null check (publico in ('inquilinos', 'proprietarios', 'todos')),
  anexos jsonb not null default '[]'::jsonb check (jsonb_typeof(anexos) = 'array'),
  criado_por uuid references public.usuarios(id) on delete set null,
  criado_em timestamptz not null default now(),
  concluido_em timestamptz
);

create table if not exists public.locacao_comunicado_envios (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  comunicado_id uuid not null references public.locacao_comunicados(id) on delete cascade,
  cliente_id uuid references public.clientes(id) on delete set null,
  nome text not null,
  email text not null,
  papeis text[] not null default '{}',
  contratos jsonb not null default '[]'::jsonb,
  situacao text not null default 'pendente' check (situacao in ('pendente', 'enviando', 'enviado', 'erro')),
  erro text check (erro is null or length(erro) <= 300),
  tentativas smallint not null default 0,
  reservado_em timestamptz,
  enviado_em timestamptz,
  unique (comunicado_id, email)
);

create index if not exists locacao_comunicados_tenant_idx on public.locacao_comunicados (tenant_id, criado_em desc);
create index if not exists locacao_comunicado_envios_fila_idx on public.locacao_comunicado_envios (comunicado_id, situacao);

alter table public.locacao_comunicados enable row level security;
alter table public.locacao_comunicado_envios enable row level security;

create policy "locacao comunicados - leitura gestao" on public.locacao_comunicados
  for select to authenticated
  using (tenant_id = (select public.auth_tenant_id()) and (select public.usuario_eh_gestor()));

create policy "locacao comunicado envios - leitura gestao" on public.locacao_comunicado_envios
  for select to authenticated
  using (tenant_id = (select public.auth_tenant_id()) and (select public.usuario_eh_gestor()));

revoke all on public.locacao_comunicados from anon, authenticated;
revoke all on public.locacao_comunicado_envios from anon, authenticated;
grant select on public.locacao_comunicados to authenticated;
grant select on public.locacao_comunicado_envios to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('locacao-comunicados', 'locacao-comunicados', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do nothing;
