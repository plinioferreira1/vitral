-- Operação da locação: estrutura aditiva, sem alterar contratos ou saldos.
create table public.locacao_operacoes (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id),
 tipo text not null check (tipo in ('manutencao','seguro','reajuste','renovacao','captacao','ocorrencia','portal')),
 estado text not null,
 contrato_id uuid references public.contratos_locacao(id) on delete set null,
 ficha_proprietario_id uuid references public.fichas_cadastrais_proprietarios(id) on delete set null,
 anuncio_id uuid references public.locacao_anuncios(id) on delete set null,
 titulo text not null check (char_length(titulo) between 1 and 240),
 imovel_ref text not null default '' check (char_length(imovel_ref)<=500),
 descricao text not null default '' check (char_length(descricao)<=6000),
 prioridade text not null default 'normal' check (prioridade in ('normal','alta','urgente')),
 responsavel text not null default '' check (char_length(responsavel)<=160),
 referencia date, prazo date,
 dados jsonb not null default '{}'::jsonb check (jsonb_typeof(dados)='object' and octet_length(dados::text)<=20000),
 criado_por uuid not null default auth.uid(),
 criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now(),
 constraint locacao_operacao_estado check (
 (tipo='manutencao' and estado in ('recebida','orcamento','aprovacao','execucao','concluida','cancelada')) or
 (tipo='seguro' and estado in ('cotacao','vigente','encerrado','cancelado')) or
 (tipo in ('reajuste','renovacao') and estado in ('conferir','rascunho','comunicado','concluido','dispensado')) or
 (tipo='captacao' and estado in ('recebida','documentacao','administracao','pronto','anunciada','cancelada')) or
 (tipo='ocorrencia' and estado in ('registrada','em_acompanhamento','resolvida')) or
 (tipo='portal' and estado in ('registrado','inativo'))),
 check (ficha_proprietario_id is null or tipo='captacao'),
 check (anuncio_id is null or tipo in ('portal','captacao')),
 check (tipo <> 'seguro' or referencia is null or prazo is null or prazo>=referencia)
);
create index locacao_operacoes_tenant_tipo on public.locacao_operacoes(tenant_id,tipo,estado);
create index locacao_operacoes_contrato on public.locacao_operacoes(contrato_id);
create index locacao_operacoes_ficha on public.locacao_operacoes(ficha_proprietario_id);
create index locacao_operacoes_anuncio on public.locacao_operacoes(anuncio_id);
create unique index locacao_operacoes_agenda_unica on public.locacao_operacoes(tenant_id,contrato_id,tipo,referencia) where tipo in ('reajuste','renovacao') and contrato_id is not null and referencia is not null;
create unique index locacao_operacoes_captacao_unica on public.locacao_operacoes(tenant_id,ficha_proprietario_id) where ficha_proprietario_id is not null;
create unique index locacao_operacoes_portal_unico on public.locacao_operacoes(tenant_id,anuncio_id,referencia,(dados->>'portal')) where tipo='portal';
alter table public.locacao_operacoes enable row level security;
revoke all on public.locacao_operacoes from anon, authenticated;
grant select on public.locacao_operacoes to authenticated;
grant insert(tenant_id,tipo,estado,contrato_id,ficha_proprietario_id,anuncio_id,titulo,imovel_ref,descricao,prioridade,responsavel,referencia,prazo,dados,criado_por) on public.locacao_operacoes to authenticated;
grant update(estado,titulo,descricao,prioridade,responsavel,referencia,prazo,dados,anuncio_id) on public.locacao_operacoes to authenticated;
create policy locacao_operacoes_leitura on public.locacao_operacoes for select to authenticated using (
 tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao')) and (tipo<>'captacao' or (select public.usuario_eh_gestor())));
create policy locacao_operacoes_inserir on public.locacao_operacoes for insert to authenticated with check (
 tenant_id=(select public.auth_tenant_id()) and criado_por=(select auth.uid()) and (select public.usuario_tem_categoria('locacao')) and (select public.usuario_pode_editar()) and (tipo<>'captacao' or (select public.usuario_eh_gestor()))
 and (contrato_id is null or exists(select 1 from public.contratos_locacao c where c.id=contrato_id and c.tenant_id=(select public.auth_tenant_id())))
 and (ficha_proprietario_id is null or exists(select 1 from public.fichas_cadastrais_proprietarios f where f.id=ficha_proprietario_id and f.tenant_id=(select public.auth_tenant_id()) and f.status='recebida'))
 and (anuncio_id is null or exists(select 1 from public.locacao_anuncios a where a.id=anuncio_id and a.tenant_id=(select public.auth_tenant_id())))
);
create policy locacao_operacoes_editar on public.locacao_operacoes for update to authenticated using (
 tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao')) and (select public.usuario_pode_editar()) and (tipo<>'captacao' or (select public.usuario_eh_gestor()))) with check (
 tenant_id=(select public.auth_tenant_id()) and (select public.usuario_tem_categoria('locacao')) and (select public.usuario_pode_editar()) and (tipo<>'captacao' or (select public.usuario_eh_gestor()))
 and (anuncio_id is null or exists(select 1 from public.locacao_anuncios a where a.id=anuncio_id and a.tenant_id=(select public.auth_tenant_id()))));
create table public.locacao_operacao_eventos (
 id uuid primary key default gen_random_uuid(), operacao_id uuid not null references public.locacao_operacoes(id) on delete cascade,
 autor_id uuid, acao text not null, estado_anterior text, estado_novo text, criado_em timestamptz not null default now()
);
create index locacao_operacao_eventos_operacao on public.locacao_operacao_eventos(operacao_id,criado_em desc);
alter table public.locacao_operacao_eventos enable row level security;
revoke all on public.locacao_operacao_eventos from anon, authenticated;
grant select on public.locacao_operacao_eventos to authenticated;
create policy locacao_operacao_eventos_leitura on public.locacao_operacao_eventos for select to authenticated using (exists(select 1 from public.locacao_operacoes o where o.id=operacao_id));
create function vitral_private.locacao_operacao_auditar() returns trigger language plpgsql security definer set search_path='' as $$
begin
 new.atualizado_em=now();
 if tg_op='INSERT' then
   insert into public.locacao_operacao_eventos(operacao_id,autor_id,acao,estado_novo) values(new.id,auth.uid(),'Criado',new.estado);
 else
   insert into public.locacao_operacao_eventos(operacao_id,autor_id,acao,estado_anterior,estado_novo) values(new.id,auth.uid(),case when new.estado is distinct from old.estado then 'Etapa alterada' else 'Dados atualizados' end,old.estado,new.estado);
 end if;
 return new;
end; $$;
-- AFTER INSERT permite a FK do histórico; timestamp de atualização é mantido separadamente.
create function vitral_private.locacao_operacao_atualizar_data() returns trigger language plpgsql set search_path='' as $$ begin new.atualizado_em=now(); return new; end; $$;
revoke all on function vitral_private.locacao_operacao_auditar() from public, anon, authenticated;
revoke all on function vitral_private.locacao_operacao_atualizar_data() from public, anon, authenticated;
create trigger locacao_operacao_atualizar_data before update on public.locacao_operacoes for each row execute function vitral_private.locacao_operacao_atualizar_data();
create trigger locacao_operacao_auditar after insert or update on public.locacao_operacoes for each row execute function vitral_private.locacao_operacao_auditar();
create table public.locacao_manutencao_orcamentos (
 id uuid primary key default gen_random_uuid(),
 operacao_id uuid not null references public.locacao_operacoes(id) on delete cascade,
 prestador text not null check (char_length(prestador) between 1 and 240),
 valor_centavos bigint not null check (valor_centavos>=0 and valor_centavos<=100000000000),
 observacoes text not null default '' check (char_length(observacoes)<=4000),
 status text not null default 'recebido' check (status in ('recebido','aprovado','recusado')),
 criado_em timestamptz not null default now(), criado_por uuid not null default auth.uid()
);
create index locacao_manutencao_orcamentos_operacao on public.locacao_manutencao_orcamentos(operacao_id);
create unique index locacao_manutencao_orcamento_aprovado on public.locacao_manutencao_orcamentos(operacao_id) where status='aprovado';
alter table public.locacao_manutencao_orcamentos enable row level security;
revoke all on public.locacao_manutencao_orcamentos from anon, authenticated;
grant select on public.locacao_manutencao_orcamentos to authenticated;
grant insert(operacao_id,prestador,valor_centavos,observacoes,status,criado_por) on public.locacao_manutencao_orcamentos to authenticated;
grant update(status) on public.locacao_manutencao_orcamentos to authenticated;
create policy locacao_orcamentos_leitura on public.locacao_manutencao_orcamentos for select to authenticated using (exists(select 1 from public.locacao_operacoes o where o.id=operacao_id and o.tipo='manutencao'));
create policy locacao_orcamentos_inserir on public.locacao_manutencao_orcamentos for insert to authenticated with check (criado_por=(select auth.uid()) and (select public.usuario_pode_editar()) and exists(select 1 from public.locacao_operacoes o where o.id=operacao_id and o.tipo='manutencao'));
create policy locacao_orcamentos_editar on public.locacao_manutencao_orcamentos for update to authenticated using ((select public.usuario_pode_editar()) and exists(select 1 from public.locacao_operacoes o where o.id=operacao_id and o.tipo='manutencao')) with check ((select public.usuario_pode_editar()) and exists(select 1 from public.locacao_operacoes o where o.id=operacao_id and o.tipo='manutencao'));
create function vitral_private.locacao_orcamento_auditar() returns trigger language plpgsql security definer set search_path='' as $$ begin
 insert into public.locacao_operacao_eventos(operacao_id,autor_id,acao,estado_anterior,estado_novo) values(new.operacao_id,auth.uid(),case when tg_op='INSERT' then 'Orçamento incluído' else 'Situação do orçamento alterada' end,case when tg_op='UPDATE' then old.status else null end,new.status);
 return new; end; $$;
revoke all on function vitral_private.locacao_orcamento_auditar() from public,anon,authenticated;
create trigger locacao_orcamento_auditar after insert or update on public.locacao_manutencao_orcamentos for each row execute function vitral_private.locacao_orcamento_auditar();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('locacao-operacao-anexos','locacao-operacao-anexos',false,26214400,array['application/pdf','image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime']);
create policy locacao_operacao_anexos_leitura on storage.objects for select to authenticated using (
 bucket_id='locacao-operacao-anexos' and exists(select 1 from public.locacao_operacoes o where o.tenant_id::text=(storage.foldername(name))[1] and o.id::text=(storage.foldername(name))[2]));
create policy locacao_operacao_anexos_inserir on storage.objects for insert to authenticated with check (
 bucket_id='locacao-operacao-anexos' and (select public.usuario_pode_editar()) and array_length(storage.foldername(name),1)=2 and exists(select 1 from public.locacao_operacoes o where o.tenant_id::text=(storage.foldername(name))[1] and o.id::text=(storage.foldername(name))[2]));
