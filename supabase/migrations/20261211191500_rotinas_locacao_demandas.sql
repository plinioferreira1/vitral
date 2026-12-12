alter table public.tarefas_mensais
  add column recorrencia_demanda_id uuid unique references public.demandas_recorrencias(id) on delete set null;

alter table public.demandas_recorrencias drop constraint demandas_recorrencias_periodicidade_check;
alter table public.demandas_recorrencias add constraint demandas_recorrencias_periodicidade_check
  check (periodicidade in ('diaria','semanal','mensal','mensal_primeiro_dia_util','locacao'));

create function public.vincular_rotina_locacao(p_tarefa uuid, p_responsavel uuid, p_inicio date)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  tarefa public.tarefas_mensais%rowtype;
  rotina uuid;
begin
  if auth.uid() is null or p_inicio is null then raise exception 'Dados incompletos'; end if;
  select * into tarefa from public.tarefas_mensais where id = p_tarefa for update;
  if not found then raise exception 'Rotina não encontrada'; end if;
  if tarefa.recorrencia_demanda_id is not null then return tarefa.recorrencia_demanda_id; end if;
  insert into public.demandas_recorrencias
    (tenant_id, solicitante_id, responsavel_id, titulo, descricao, periodicidade, dia_base, proxima_data)
    values (tarefa.tenant_id, auth.uid(), p_responsavel, tarefa.nome, tarefa.regra, 'locacao', 1, p_inicio)
    returning id into rotina;
  update public.tarefas_mensais set recorrencia_demanda_id = rotina where id = tarefa.id and tenant_id = tarefa.tenant_id;
  if not found then raise exception 'Não foi possível vincular a rotina'; end if;
  return rotina;
end;
$$;
revoke all on function public.vincular_rotina_locacao(uuid, uuid, date) from public, anon;
grant execute on function public.vincular_rotina_locacao(uuid, uuid, date) to authenticated;

-- Rotinas vinculadas são pausadas na Central de Demandas. Preserve a regra e o histórico.
create function public.preservar_rotina_locacao_vinculada()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if old.recorrencia_demanda_id is not null then
    raise exception 'Pause a rotina vinculada em Demandas';
  end if;
  return old;
end;
$$;
create trigger preservar_rotina_locacao_vinculada before delete on public.tarefas_mensais
for each row execute function public.preservar_rotina_locacao_vinculada();
revoke all on function public.preservar_rotina_locacao_vinculada() from public, anon, authenticated;
