-- RLS protege linhas, mas não protege TRUNCATE/MAINTAIN/REFERENCES/TRIGGER.
-- Preserva leitura/escrita já autorizada para usuários autenticados, não libera acesso anônimo.
-- A sincronização do Zoho utiliza service_role, cujos privilégios não são alterados.

revoke all on table
  public.condominio_administradoras,
  public.debitos_solicitacoes,
  public.debitos_respostas_email
from public, anon, authenticated;

-- Cadastro e atualização de administradoras feitos pela equipe, sujeitos a RLS.
grant select, insert, update, delete
on table public.condominio_administradoras to authenticated;

-- Solicitações de condomínio: criação e conferência pela equipe, sujeitas a RLS.
grant select, insert, update
on table public.debitos_solicitacoes to authenticated;

-- Respostas importadas pelo servidor. Usuários apenas consultam, sempre sujeitos a RLS.
grant select on table public.debitos_respostas_email to authenticated;

do $$
begin
  if has_table_privilege('anon','public.debitos_respostas_email','TRUNCATE')
    or has_table_privilege('anon','public.condominio_administradoras','TRUNCATE')
    or has_table_privilege('authenticated','public.debitos_solicitacoes','TRUNCATE') then
    raise exception 'Permissão destrutiva inesperada no Controle de Débitos';
  end if;
  if not has_table_privilege('authenticated','public.debitos_respostas_email','SELECT')
    or not has_table_privilege('authenticated','public.debitos_solicitacoes','INSERT')
    or not has_table_privilege('authenticated','public.condominio_administradoras','UPDATE')
    or not has_table_privilege('service_role','public.debitos_respostas_email','INSERT') then
    raise exception 'Permissões necessárias ao Controle de Débitos não foram preservadas';
  end if;
end $$;
