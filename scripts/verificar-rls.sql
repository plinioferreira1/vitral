-- Verificação de RLS e migrations do Vitral (somente leitura).
-- Como rodar: cole no SQL Editor do Supabase com a role postgres ou
-- service_role e execute por blocos. Não altera nada no banco: só SELECTs.
-- Da auditoria de 05/12/2026 (achado M3): o código mostra RLS por tenant
-- desde a primeira migration, mas a cobertura das 128 tabelas no banco em
-- produção ainda não foi confirmada diretamente.

-- 1. Tabelas do schema public sem RLS ligado (o esperado é zero linhas).
select schemaname, tablename
from pg_tables
where schemaname = 'public' and rowsecurity = false;

-- 2. Políticas existentes (procurar permissões amplas para anon/authenticated).
select schemaname, tablename, policyname, permissive, roles, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 3. Resumo: quantas tabelas têm RLS ligada e quantas não têm.
select count(*) filter (where rowsecurity) as com_rls,
       count(*) filter (where not rowsecurity) as sem_rls,
       count(*) as total
from pg_tables
where schemaname = 'public';

-- 4. Migrations aplicadas no banco (comparar com supabase/migrations/).
select version from supabase_migrations.schema_migrations order by version;
