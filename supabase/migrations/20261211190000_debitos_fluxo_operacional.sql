-- O item de débito continua sendo o registro original; o histórico continua em debitos_eventos.
create or replace function public.debitos_atualizar_fluxo(
  p_item uuid, p_etapa text, p_evidencia text, p_validade date,
  p_competencia_boleto date, p_sem_protesto boolean
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  item public.debitos_itens%rowtype;
  verificacao public.debitos_verificacoes%rowtype;
  contrato public.contratos_locacao%rowtype;
  anterior text;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  referencia_data date;
  nome text;
begin
  if auth.uid() is null or public.debitos_pode_operar() is distinct from true then
    raise exception 'Operação não autorizada';
  end if;
  select * into item from public.debitos_itens
    where id = p_item and tenant_id = public.auth_tenant_id() for update;
  if not found then raise exception 'Débito não encontrado'; end if;
  select * into strict verificacao from public.debitos_verificacoes
    where id = item.verificacao_id and tenant_id = item.tenant_id;
  select * into strict contrato from public.contratos_locacao
    where id = verificacao.contrato_id and tenant_id = item.tenant_id;
  select u.nome into nome from public.usuarios u where u.id = auth.uid();
  if nullif(btrim(p_evidencia), '') is null or length(p_evidencia) > 300 then
    raise exception 'Informe a referência do envio, consulta, comprovante ou boleto';
  end if;
  anterior := coalesce(item.situacao, '');
  if p_etapa = 'guia_enviada' and anterior not in ('sacra_a_pagar','sacra_paga','boleto_lancado','recuperado','pago_na_origem') then
    if item.anexo_caminho is null then raise exception 'Anexe a guia antes de registrar o envio'; end if;
  elsif p_etapa = 'sacra_a_pagar' and anterior not in ('sacra_paga','boleto_lancado','recuperado','pago_na_origem') then
    if item.anexo_caminho is null or p_validade is null or p_validade < hoje or coalesce(item.valor, 0) <= 0 then
      raise exception 'Informe valor e guia anexada com validade vigente';
    end if;
    if p_sem_protesto is distinct from true then raise exception 'Confirme a ausência de protesto'; end if;
    if verificacao.tipo = 'iptu_tlp' and coalesce(nullif(btrim(contrato.iptu_inscricao), ''), (
      select nullif(btrim(i.inscricao_iptu), '') from public.imoveis i where i.id = contrato.imovel_id and i.tenant_id = item.tenant_id
    )) is null then raise exception 'Inscrição de IPTU/TLP não confirmada'; end if;
    if (case verificacao.tipo when 'condominio' then contrato.responsavel_condominio else contrato.responsavel_iptu end)
      is distinct from 'locatario' then raise exception 'Confirme no contrato a responsabilidade do locatário'; end if;
    if item.referencia ~ '^(0[1-9]|1[0-2])/[0-9]{4}$' then
      referencia_data := to_date('01/' || item.referencia, 'DD/MM/YYYY');
    elsif item.referencia ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then
      referencia_data := (item.referencia || '-01')::date;
    elsif verificacao.tipo = 'iptu_tlp' and item.referencia ~ '^[0-9]{4}$' then
      -- Exercício anual sem uma competência inequívoca: conservador em contratos iniciados no ano.
      referencia_data := (item.referencia || '-01-01')::date;
    end if;
    if contrato.vigencia_inicio is null or referencia_data is null
      or referencia_data < contrato.vigencia_inicio then
      raise exception 'A competência do débito precisa estar confirmada e dentro da locação';
    end if;
  elsif p_etapa = 'sacra_paga' and anterior = 'sacra_a_pagar' then
    null; -- Referência da comprovação obrigatória; guia enviada sozinha não altera o saldo.
  elsif p_etapa = 'boleto_lancado' and anterior = 'sacra_paga' then
    if p_competencia_boleto is null or extract(day from p_competencia_boleto) <> 1 then
      raise exception 'Informe a competência do boleto';
    end if;
  elsif p_etapa = 'recuperado' and anterior = 'boleto_lancado' then
    null; -- Referência do recebimento obrigatório.
  elsif p_etapa = 'pago_na_origem' and anterior not in ('sacra_paga','boleto_lancado','recuperado','pago_na_origem') then
    null; -- Referência da confirmação da origem obrigatória.
  else
    raise exception 'Etapa incompatível com a situação atual do débito';
  end if;

  update public.debitos_itens set situacao = p_etapa where id = item.id;
  insert into public.debitos_eventos (tenant_id, contrato_id, verificacao_id, acao, descricao, anterior, novo, usuario_id, usuario_nome)
  values (item.tenant_id, contrato.id, verificacao.id, 'fluxo_debito',
    (case p_etapa when 'guia_enviada' then 'Guia enviada' when 'sacra_a_pagar' then 'A pagar pela Sacra'
      when 'sacra_paga' then 'Pagamento da Sacra comprovado' when 'boleto_lancado' then 'Lançado no boleto'
      when 'recuperado' then 'Recebimento confirmado' else 'Pagamento confirmado na origem' end)
      || ' · ' || btrim(p_evidencia) || coalesce(' · competência do boleto ' || to_char(p_competencia_boleto, 'MM/YYYY'), ''),
    jsonb_build_object('item_id', item.id, 'situacao', anterior),
    jsonb_build_object('item_id', item.id, 'situacao', p_etapa, 'evidencia', btrim(p_evidencia),
      'validade_guia', p_validade, 'competencia_boleto', p_competencia_boleto, 'sem_protesto', p_sem_protesto),
    auth.uid(), nome);
end;
$$;
revoke all on function public.debitos_atualizar_fluxo(uuid,text,text,date,date,boolean) from public, anon;
grant execute on function public.debitos_atualizar_fluxo(uuid,text,text,date,date,boolean) to authenticated;
-- Transições de saldo só pela operação auditada. Aplicativo atual não edita itens por UPDATE direto.
revoke update on public.debitos_itens from authenticated;

create or replace function public.debitos_guardar_item()
returns trigger language plpgsql set search_path = ''
as $$
declare
  verificacao public.debitos_verificacoes%rowtype;
  unidade uuid;
  chave_referencia text;
  chave_parcela text;
begin
  if tg_op = 'DELETE' then
    if old.situacao in ('guia_enviada','sacra_a_pagar','sacra_paga','boleto_lancado','recuperado','pago_na_origem') then
      raise exception 'Débito com histórico operacional não pode ser removido';
    end if;
    return old;
  end if;
  select * into strict verificacao from public.debitos_verificacoes v
    where v.id = new.verificacao_id and v.tenant_id = new.tenant_id;
  if new.referencia is null or (new.referencia !~ '^(0[1-9]|1[0-2])/[0-9]{4}$'
    and new.referencia !~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
    and not (new.referencia ~ '^[0-9]{4}$' and verificacao.tipo = 'iptu_tlp')) then
    raise exception 'Informe a referência como MM/AAAA ou, para IPTU/TLP, o exercício';
  end if;
  if new.situacao in ('guia_enviada','sacra_a_pagar','sacra_paga','boleto_lancado','recuperado','pago_na_origem') then
    raise exception 'Registre a etapa a partir de um débito existente';
  end if;
  select coalesce(c.imovel_id, c.id) into strict unidade from public.contratos_locacao c where c.id = verificacao.contrato_id;
  chave_referencia := new.referencia;
  if chave_referencia ~ '^(0[1-9]|1[0-2])/[0-9]{4}$' then
    chave_referencia := split_part(chave_referencia, '/', 2) || '-' || split_part(chave_referencia, '/', 1);
  end if;
  chave_parcela := regexp_replace(lower(regexp_replace(coalesce(new.parcela, ''), '\s+', '', 'g')), '^0*([0-9]+)(/[0-9]+)?$', '\1');
  perform pg_advisory_xact_lock(hashtextextended(new.tenant_id::text || unidade::text || verificacao.tipo, 0));
  if exists (
    select 1 from public.debitos_itens i
    join public.debitos_verificacoes v on v.id = i.verificacao_id
    join public.contratos_locacao c on c.id = v.contrato_id
    cross join lateral (select lower(regexp_replace(coalesce(nullif(i.referencia, ''), to_char(v.competencia, 'YYYY-MM')), '\s+', '', 'g')) as ref) r
    where i.tenant_id = new.tenant_id and coalesce(c.imovel_id, c.id) = unidade and v.tipo = verificacao.tipo
      and case when r.ref ~ '^(0[1-9]|1[0-2])/[0-9]{4}$' then split_part(r.ref, '/', 2) || '-' || split_part(r.ref, '/', 1) else r.ref end = chave_referencia
      and regexp_replace(lower(regexp_replace(coalesce(i.parcela, ''), '\s+', '', 'g')), '^0*([0-9]+)(/[0-9]+)?$', '\1') = chave_parcela
  ) then raise exception 'Já existe débito desta unidade, encargo, referência e parcela'; end if;
  return new;
end;
$$;
create trigger debitos_guardar_item before insert or delete on public.debitos_itens
for each row execute function public.debitos_guardar_item();
revoke all on function public.debitos_guardar_item() from public, anon, authenticated;

-- Altera o calendário padrão; mantém configurações personalizadas.
alter table public.debitos_config alter column meses_iptu set default array[5,6,7,8,9,10]::smallint[];
update public.debitos_config set meses_iptu = array[5,6,7,8,9,10]::smallint[]
where meses_iptu = array[1,2,3,4,5,6,7,8,9,10]::smallint[];
