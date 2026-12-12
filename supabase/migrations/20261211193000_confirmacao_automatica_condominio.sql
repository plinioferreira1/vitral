create function public.debitos_confirmar_resposta_zoho(p_resposta uuid, p_itens uuid[])
returns integer language plpgsql security invoker set search_path = ''
as $$
declare
  resposta public.debitos_respostas_email%rowtype;
  pedido public.debitos_solicitacoes%rowtype;
  item record;
  quantidade integer := 0;
begin
  select * into resposta from public.debitos_respostas_email where id = p_resposta;
  if not found or resposta.tem_anexo then return 0; end if;
  select * into pedido from public.debitos_solicitacoes
    where id = resposta.solicitacao_id and tenant_id = resposta.tenant_id for update;
  if not found or pedido.status = 'falha' or pedido.codigo_resposta is null
    or lower(resposta.remetente) <> lower(trim(pedido.destinatario))
    or resposta.recebido_em < pedido.enviado_em
    or position('[vitral:' || lower(pedido.codigo_resposta) || ']' in lower(resposta.assunto)) = 0 then
    return 0;
  end if;
  for item in
    select i.id, i.verificacao_id, i.contrato_id
      from public.debitos_solicitacao_itens i
      where i.solicitacao_id = pedido.id and i.id = any(p_itens) and i.resultado is null
      order by i.verificacao_id for update
  loop
    update public.debitos_verificacoes v
      set status = 'sem_debitos', verificado_em = resposta.recebido_em, verificado_por = null,
          verificado_por_nome = 'Resposta da administradora (Zoho)'
      where v.id = item.verificacao_id and v.tenant_id = pedido.tenant_id and v.contrato_id = item.contrato_id
        and v.tipo = 'condominio' and v.competencia = pedido.competencia
        and v.solicitacao_id = pedido.id and v.status in ('pendente','aguardando_administradora')
        and not exists (select 1 from public.debitos_itens d where d.verificacao_id = v.id);
    if found then
      update public.debitos_solicitacao_itens set resultado = 'sem_debito' where id = item.id;
      insert into public.debitos_eventos
        (tenant_id, contrato_id, verificacao_id, solicitacao_id, administradora_id, acao, descricao, novo, usuario_nome)
      values (pedido.tenant_id, item.contrato_id, item.verificacao_id, pedido.id, pedido.administradora_id,
        'conferencia_automatica_zoho', 'Condomínio sem débitos nesta competência, conforme resposta identificada da administradora.',
        jsonb_build_object('resposta_email_id', resposta.id, 'competencia', pedido.competencia, 'status', 'sem_debitos'), 'VITRAL');
      quantidade := quantidade + 1;
    end if;
  end loop;
  if quantidade > 0 then
    update public.debitos_solicitacoes set
      status = case when exists (select 1 from public.debitos_solicitacao_itens i
        where i.solicitacao_id = pedido.id and (i.resultado is null or i.resultado = 'nao_informado')) then 'respondido' else 'conferido' end,
      respondido_em = coalesce(respondido_em, resposta.recebido_em)
      where id = pedido.id;
  end if;
  return quantidade;
end;
$$;
revoke all on function public.debitos_confirmar_resposta_zoho(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.debitos_confirmar_resposta_zoho(uuid, uuid[]) to service_role;
