-- Fluxo de pagamento das negociações de venda (pedido da direção, 02/12/2026).
--
-- Cada negociação passa a guardar a composição do pagamento como lista de
-- itens: [{ "tipo": "entrada"|"financiamento"|..., "valor_centavos": 123,
-- "data": "AAAA-MM-DD"|null, "banco": "...", "observacao": "..." }].
-- A forma e os tipos são validados no servidor (src/lib/negociacoes/fluxo.ts,
-- com teste); aqui o banco garante que é uma lista de até 30 itens.
--
-- Compatível com a versão anterior do sistema: quem gravar sem enviar
-- "fluxo_pagamento" mantém o fluxo já gravado (não apaga).

alter table public.vendas_negociacoes
  add column if not exists fluxo_pagamento jsonb not null default '[]'::jsonb;

alter table public.vendas_negociacoes
  drop constraint if exists vendas_negociacoes_fluxo_pagamento_lista;
alter table public.vendas_negociacoes
  add constraint vendas_negociacoes_fluxo_pagamento_lista
  check (jsonb_typeof(fluxo_pagamento) = 'array' and jsonb_array_length(fluxo_pagamento) <= 30);

-- Mesma função em produção (conferida em 02/12/2026), acrescida apenas do
-- fluxo de pagamento. Permissões (EXECUTE só para service_role) são mantidas
-- pelo CREATE OR REPLACE.
CREATE OR REPLACE FUNCTION public.vendas_negociacao_salvar(p_id uuid, p_tenant_id uuid, p_usuario_id uuid, p_dados jsonb, p_versao timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n public.vendas_negociacoes; anterior jsonb; resp uuid; corr uuid;
begin
  if not exists (select 1 from public.usuarios u where u.id=p_usuario_id and u.tenant_id=p_tenant_id and u.ativo
    and (u.nivel_acesso in ('diretor','gerente') or (u.nivel_acesso in ('supervisor','gerente_locacao')
      and exists(select 1 from public.usuario_categorias c where c.usuario_id=u.id and c.categoria='venda'))))
  then raise exception 'Sem permissão para alterar negociações.' using errcode='42501'; end if;
  resp := (p_dados->>'responsavel_id')::uuid;
  corr := nullif(p_dados->>'corretor_id','')::uuid;
  if not exists(select 1 from public.usuarios u where u.id=resp and u.tenant_id=p_tenant_id and u.ativo
    and (u.nivel_acesso in ('diretor','gerente','auxiliar') or (u.nivel_acesso in ('supervisor','gerente_locacao')
      and exists(select 1 from public.usuario_categorias c where c.usuario_id=u.id and c.categoria='venda'))))
  then raise exception 'Escolha um responsável ativo com acesso a Vendas.'; end if;
  if corr is not null and not exists(select 1 from public.corretores c where c.id=corr and c.tenant_id=p_tenant_id)
  then raise exception 'Corretor inválido.'; end if;
  select * into n from public.vendas_negociacoes where id=p_id and tenant_id=p_tenant_id for update;
  if found then
    if n.situacao <> 'em_andamento' then raise exception 'Negociação já encerrada.'; end if;
    if p_versao is distinct from n.atualizado_em then raise exception 'Esta negociação mudou. Atualize a página antes de salvar.'; end if;
    anterior := to_jsonb(n);
  else
    if p_versao is not null then raise exception 'Negociação não encontrada.'; end if;
    n.id := p_id; n.tenant_id := p_tenant_id; n.criado_por := p_usuario_id;
    n.criado_em := clock_timestamp(); n.situacao := 'em_andamento';
  end if;
  n.cliente_nome := trim(p_dados->>'cliente_nome');
  n.telefone := coalesce(p_dados->>'telefone','');
  n.vendedor_nome := coalesce(p_dados->>'vendedor_nome','');
  n.codigo_san := left(btrim(coalesce(p_dados->>'codigo_san','')),60);
  n.imovel_endereco := trim(p_dados->>'imovel_endereco');
  n.corretor_id := corr; n.responsavel_id := resp;
  n.valor := (p_dados->>'valor')::numeric;
  n.data_abertura := (p_dados->>'data_abertura')::date;
  if n.data_abertura > (now() at time zone 'America/Sao_Paulo')::date then raise exception 'A abertura não pode ser futura.'; end if;
  n.previsao_fechamento := nullif(p_dados->>'previsao_fechamento','')::date;
  n.proxima_acao := coalesce(p_dados->>'proxima_acao','');
  n.data_acompanhamento := nullif(p_dados->>'data_acompanhamento','')::date;
  n.observacoes := coalesce(p_dados->>'observacoes','');
  -- Novo: fluxo de pagamento. Sem a chave no envio, mantém o que já existe.
  n.fluxo_pagamento := coalesce(p_dados->'fluxo_pagamento', n.fluxo_pagamento, '[]'::jsonb);
  if jsonb_typeof(n.fluxo_pagamento) <> 'array' or jsonb_array_length(n.fluxo_pagamento) > 30
  then raise exception 'Fluxo de pagamento inválido.'; end if;
  n.atualizado_em := clock_timestamp();
  if anterior is null then insert into public.vendas_negociacoes select n.*;
  else update public.vendas_negociacoes set
    cliente_nome=n.cliente_nome, telefone=n.telefone, vendedor_nome=n.vendedor_nome, codigo_san=n.codigo_san,
    imovel_endereco=n.imovel_endereco, corretor_id=n.corretor_id, responsavel_id=n.responsavel_id,
    valor=n.valor, data_abertura=n.data_abertura, previsao_fechamento=n.previsao_fechamento,
    proxima_acao=n.proxima_acao, data_acompanhamento=n.data_acompanhamento,
    observacoes=n.observacoes, fluxo_pagamento=n.fluxo_pagamento, atualizado_em=n.atualizado_em where id=n.id;
  end if;
  insert into public.vendas_negociacao_eventos(negociacao_id,tenant_id,usuario_id,acao,dados)
    values(n.id,p_tenant_id,p_usuario_id,case when anterior is null then 'Cadastro' else 'Edição' end,
      jsonb_build_object('antes',anterior,'depois',to_jsonb(n)));
  return n.id;
end $function$;
