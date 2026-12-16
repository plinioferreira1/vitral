alter table public.rescisoes_locacao
  drop constraint rescisoes_locacao_status_check,
  add constraint rescisoes_locacao_status_check check (status in ('em_andamento','concluida','cancelada')),
  add column cancelada_em timestamptz,
  add column cancelada_por uuid,
  add column motivo_cancelamento text,
  add constraint cancelamento_registrado check (status <> 'cancelada' or
    (cancelada_em is not null and cancelada_por is not null and concluida_em is null and nullif(trim(motivo_cancelamento),'') is not null));

create function public.validar_cancelamento_rescisao() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status='cancelada' then raise exception 'Solicitação já cancelada'; end if;
  if new.status='cancelada' then
    if old.status <> 'em_andamento' or old.contrato_id <> new.contrato_id or
       not exists (select from public.contratos_locacao where id=old.contrato_id and tenant_id=old.tenant_id and ativo for update)
    then raise exception 'Contrato ou pedido já encerrado'; end if;
    new.cancelada_em := now();
    new.cancelada_por := auth.uid();
  end if;
  return new;
end;
$$;
create trigger validar_cancelamento before update on public.rescisoes_locacao
  for each row execute function public.validar_cancelamento_rescisao();

-- Uma aba antiga não deve alterar etapas ou itens após a desistência.
create function public.proteger_etapa_cancelada() returns trigger
language plpgsql set search_path = '' as $$
declare pedido uuid;
begin
  if tg_table_name='rescisao_etapas' then pedido:=old.rescisao_id;
  else select rescisao_id into pedido from public.rescisao_etapas where id=old.etapa_id;
  end if;
  perform 1 from public.rescisoes_locacao where id=pedido and status<>'cancelada' for update;
  if not found then raise exception 'Solicitação indisponível'; end if;
  return new;
end;
$$;
create trigger proteger_etapa before update on public.rescisao_etapas for each row execute function public.proteger_etapa_cancelada();
create trigger proteger_item before update on public.rescisao_checklist_itens for each row execute function public.proteger_etapa_cancelada();

-- Reserva atômica antes de chamar o SMTP e histórico de respostas enviadas.
create table public.debitos_replicas (
  resposta_id uuid primary key references public.debitos_respostas_email(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  autor_id uuid not null,
  autor_nome text not null,
  corpo text not null check (length(corpo) between 1 and 5000),
  criado_em timestamptz not null default now(),
  enviada_em timestamptz
);
alter table public.debitos_replicas enable row level security;
revoke all on public.debitos_replicas from anon, authenticated;
grant select on public.debitos_replicas to authenticated;
grant select,insert,update on public.debitos_replicas to service_role;
create policy "Consultar respostas enviadas" on public.debitos_replicas for select to authenticated
  using (tenant_id=public.auth_tenant_id() and public.debitos_pode_ver());
