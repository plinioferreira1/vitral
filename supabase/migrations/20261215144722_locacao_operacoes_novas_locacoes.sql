alter table public.locacao_operacoes drop constraint locacao_operacoes_tipo_check, drop constraint locacao_operacao_estado, drop constraint locacao_operacoes_check1;
alter table public.locacao_operacoes add constraint locacao_operacoes_tipo_check check(tipo in ('manutencao','seguro','reajuste','renovacao','captacao','ocorrencia','portal','nova_locacao')),
add constraint locacao_operacoes_check1 check(anuncio_id is null or tipo in ('portal','captacao','nova_locacao')),
add constraint locacao_operacao_estado check (
 (tipo='manutencao' and estado in ('recebida','orcamento','aprovacao','execucao','concluida','cancelada')) or
 (tipo='seguro' and estado in ('cotacao','vigente','encerrado','cancelado')) or
 (tipo in ('reajuste','renovacao') and estado in ('conferir','rascunho','comunicado','concluido','dispensado')) or
 (tipo='captacao' and estado in ('recebida','documentacao','administracao','pronto','anunciada','cancelada')) or
 (tipo='ocorrencia' and estado in ('registrada','em_acompanhamento','resolvida')) or
 (tipo='portal' and estado in ('registrado','inativo')) or
 (tipo='nova_locacao' and estado in ('interesse','visita','analise','contrato','chaves','concluida','cancelada')));
