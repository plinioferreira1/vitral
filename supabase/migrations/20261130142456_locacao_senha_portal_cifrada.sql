-- Senha do portal da administradora, guardada CIFRADA (AES-256-GCM, chave
-- só na variável de ambiente PORTAL_SENHAS_CHAVE da Vercel). Pedido da
-- direção em 30/11/2026: mostrar na página do contrato para quem edita a
-- Locação. A coluna antiga contratos_locacao.portal_administradora_senha
-- continua vazia e travada pela restrição contratos_locacao_sem_senha_portal.
--
-- Nenhum usuário logado lê ou grava estas tabelas direto: o servidor confere
-- a permissão (Locação + usuario_pode_editar), decifra e registra cada
-- visualização, cópia, alteração ou remoção em locacao_portal_senha_eventos.

create table if not exists public.locacao_portal_senhas (
  contrato_id uuid primary key references public.contratos_locacao(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  senha_cifrada text not null check (senha_cifrada like 'v1:%' and length(senha_cifrada) <= 1000),
  atualizado_por uuid references public.usuarios(id) on delete set null,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.locacao_portal_senha_eventos (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  contrato_id uuid not null references public.contratos_locacao(id) on delete cascade,
  usuario_id uuid references public.usuarios(id) on delete set null,
  acao text not null check (acao in ('visualizou', 'copiou', 'alterou', 'removeu')),
  criado_em timestamptz not null default now()
);

create index if not exists locacao_portal_senha_eventos_contrato_idx
  on public.locacao_portal_senha_eventos (contrato_id, criado_em desc);

alter table public.locacao_portal_senhas enable row level security;
alter table public.locacao_portal_senha_eventos enable row level security;

-- só a gestão consulta o registro de acessos pela tela
create policy "portal senha eventos - leitura gestao" on public.locacao_portal_senha_eventos
  for select to authenticated
  using (tenant_id = (select public.auth_tenant_id()) and (select public.usuario_eh_gestor()));

revoke all on public.locacao_portal_senhas from anon, authenticated;
revoke all on public.locacao_portal_senha_eventos from anon, authenticated;
grant select on public.locacao_portal_senha_eventos to authenticated;
