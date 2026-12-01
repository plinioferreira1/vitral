-- Endurece as permissões dos papéis de acesso à API.
-- RLS filtra linhas mas não protege TRUNCATE, TRIGGER, REFERENCES ou MAINTAIN.
-- Mantém inalterados os direitos SELECT, INSERT, UPDATE e DELETE existentes.
-- Não altera privilégios de service_role, postgres e demais papéis administrativos.

do $$
declare tabela record;
begin
  for tabela in
    select distinct table_name
    from information_schema.role_table_grants
    where table_schema='public'
      and grantee in ('anon','authenticated')
      and privilege_type in ('TRUNCATE','TRIGGER','REFERENCES','MAINTAIN')
  loop
    execute format(
      'revoke truncate, trigger, references, maintain on table %I.%I from anon, authenticated',
      'public', tabela.table_name
    );
  end loop;
end $$;

-- Falhar sem deixar uma migração parcialmente concluída se restar exposição.
do $$
begin
  if exists (
    select 1 from information_schema.role_table_grants
    where table_schema='public'
      and grantee in ('anon','authenticated')
      and privilege_type in ('TRUNCATE','TRIGGER','REFERENCES','MAINTAIN')
  ) then
    raise exception 'Permissões de DDL/manutenção ainda concedidas a anon/authenticated';
  end if;
  if not has_table_privilege('authenticated','public.financeiro_lancamentos','SELECT')
     or not has_table_privilege('authenticated','public.debitos_solicitacoes','UPDATE')
     or not has_table_privilege('service_role','public.debitos_respostas_email','INSERT') then
    raise exception 'Privilégio operacional crítico perdido';
  end if;
end $$;
