alter table public.contratos_locacao add column prazo_indeterminado boolean not null default false;

-- Uma renovação confirmada com novo vencimento retoma o prazo determinado.
create function vitral_private.aplicar_ciclo_locacao() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  anterior bigint;
  novo bigint;
begin
  if new.tipo = 'renovacao' and new.estado = 'concluido' and new.dados->>'renovado' = 'sim' then
    if tg_op = 'INSERT' or old.estado <> 'concluido' then
      update public.contratos_locacao set prazo_indeterminado = false
        where tenant_id=new.tenant_id and id=new.contrato_id and prazo_indeterminado;
    end if;
    return new;
  end if;
  if new.tipo <> 'reajuste' then return new; end if;
  if tg_op='UPDATE' and old.dados->>'aplicado'='sim' then
    if new.estado is distinct from old.estado or new.referencia is distinct from old.referencia
       or new.dados is distinct from old.dados then
      raise exception 'Reajuste já registrado no histórico.';
    end if;
    return new;
  end if;
  if new.estado='concluido' and new.dados->>'aplicado'='sim' then
    anterior := (new.dados->>'base_centavos')::bigint;
    novo := (new.dados->>'novo_centavos')::bigint;
    if anterior is null or novo is null or anterior<=0 or novo<=0 or new.referencia is null then
      raise exception 'Informe os dois valores do reajuste.';
    end if;
    update public.contratos_locacao c set aluguel_valor=novo::numeric/100
    where c.tenant_id=new.tenant_id and c.id=new.contrato_id and c.ativo
      and c.vigencia_inicio < new.referencia
      and (c.vigencia_inicio + make_interval(years => extract(year from new.referencia)::int - extract(year from c.vigencia_inicio)::int))::date = new.referencia
      and (c.aluguel_valor is null or c.aluguel_valor*100=anterior)
      and not exists(select 1 from public.locacao_operacoes o where o.contrato_id=new.contrato_id and o.tenant_id=new.tenant_id and o.tipo='reajuste' and o.estado='concluido' and o.referencia>new.referencia);
    if not found then raise exception 'Confira o aluguel anterior e a referência do contrato.'; end if;
  end if;
  return new;
end; $$;
revoke all on function vitral_private.aplicar_ciclo_locacao() from public,anon,authenticated;
create trigger locacao_ciclo_valores after insert or update on public.locacao_operacoes
for each row when (new.tipo in ('renovacao','reajuste')) execute function vitral_private.aplicar_ciclo_locacao();
