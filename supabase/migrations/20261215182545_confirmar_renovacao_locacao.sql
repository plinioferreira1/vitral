-- Só a confirmação explícita altera o término. A operação e o contrato
-- são gravados na mesma transação, com as permissões de quem confirma.
create function vitral_private.confirmar_renovacao_locacao()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  fim date;
begin
  if tg_op = 'UPDATE' and old.tipo = 'renovacao' and old.estado = 'concluido'
     and old.dados->>'renovado' = 'sim' then
    if new.estado is distinct from old.estado or new.referencia is distinct from old.referencia
       or new.dados->>'novo_fim' is distinct from old.dados->>'novo_fim'
       or new.dados->>'renovado' is distinct from 'sim' then
      raise exception 'Renovação já registrada. Confira a vigência no contrato.';
    end if;
    return new;
  end if;
  if new.tipo = 'renovacao' and new.estado = 'concluido' and new.dados->>'renovado' = 'sim' then
    fim := (new.dados->>'novo_fim')::date;
    if new.referencia is null or fim is null or not isfinite(fim) or fim <= new.referencia then
      raise exception 'Informe uma data posterior ao vencimento anterior.';
    end if;
    update public.contratos_locacao
       set vigencia_fim = fim
     where tenant_id = new.tenant_id and id = new.contrato_id and ativo
       and vigencia_fim = new.referencia;
    if not found then
      raise exception 'Contrato inativo, sem acesso ou com vencimento alterado.';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function vitral_private.confirmar_renovacao_locacao() from public, anon, authenticated;
create trigger confirmar_renovacao_locacao after insert or update on public.locacao_operacoes
for each row when (new.tipo = 'renovacao')
execute function vitral_private.confirmar_renovacao_locacao();
