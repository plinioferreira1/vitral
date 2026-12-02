# Negociações de venda

Em **Vendas → Negociações**, a equipe cadastra oportunidades antes da abertura do processo operacional. O Início mostra o saldo em andamento, os encerramentos do mês e os três próximos acompanhamentos. O auxiliar pode consultar; gestão e supervisores com Vendas podem cadastrar e encerrar. Corretores e social media não recebem acesso operacional novo.

## Uso

1. Clique em **Nova negociação**, registre cliente, imóvel, responsável e data de abertura. Valor, vendedor e demais informações podem ser completados durante o acompanhamento.
2. Salve o cadastro antes de fechar a venda. Para converter, informe vendedor, valor positivo e escolha um modelo ativo de Vendas.
3. **Fechar venda e criar processo** cria o processo ativo, com comprador, vendedor, imóvel, valor, corretor, responsável e etapas sequenciais do catálogo da mesma empresa. O histórico do processo identifica a negociação de origem. A negociação mantém um link para o processo.
4. **Marcar como perdida** exige um motivo e mantém o registro no histórico, sem criar processo.

### Acompanhamento do dia a dia (dezembro/2026)

- **Precisam de atenção**: contatos atrasados, de hoje e negociações sem próximo contato aparecem no topo; um clique filtra a lista e outro limpa.
- **Pesquisa** sem acento por cliente, imóvel, código SAN, telefone (com ou sem máscara), vendedor, próxima ação, corretor e responsável. Filtros de situação, responsável e corretor e **ordenação** (próximo contato com atrasados primeiro, maior valor, abertura mais recente, cliente A–Z). Responsável e corretor também filtram os resultados do mês; a pesquisa só a lista.
- **Lista como planilha** no computador (uma linha por negociação: cliente/imóvel, valor, corretor e responsável, próximo contato) e cartões no celular. WhatsApp abre direto pelo telefone.
- **Reagendar em um clique** (Amanhã, +3 e +7 dias) na lista e, na página da negociação, **Registrar próximo passo** (próxima ação + data) sem abrir o cadastro inteiro. A gravação usa a mesma função do banco e a versão lida na tela (`registrarAcompanhamento`), então nunca sobrescreve alteração feita por outra pessoa.
- **Cadastro em seções** (Cliente e imóvel · Proposta e responsáveis · Acompanhamento), corretor com pesquisa e **aviso de possível duplicidade** enquanto se digita (mesmo código SAN, ou mesmo cliente + mesmo imóvel entre as negociações em andamento). O aviso não bloqueia e não apaga o que foi digitado.
- **Página da negociação**: resumo (valor, corretor, responsável, próximo contato, telefone, vendedor, SAN, dias em negociação), lista do que falta para fechar a venda (as mesmas exigências do banco: vendedor, valor positivo e modelo ativo) e confirmação antes de converter ou marcar perda.
- **Histórico legível**: cada edição mostra o que mudou (antes → depois), com nomes no lugar de identificadores, e a **evolução do valor** resume propostas e contrapropostas. Tudo lido dos retratos que o banco já guarda (`dados.antes`/`dados.depois`); regras puras em `src/lib/negociacoes/historico.ts` (com teste).

Regras de pesquisa, ordenação, duplicidade, datas e pendências em `src/lib/negociacoes/regras.ts` (testes em `pesquisa.test.ts`). Nada disso muda critério de conversão, VGV ou comissão.

**Fluxo de pagamento (dez/2026):** coluna `vendas_negociacoes.fluxo_pagamento` (jsonb, lista de até 30 itens; migration `20261202120000`), gravada pela mesma `vendas_negociacao_salvar` — sem a chave no envio, o fluxo já gravado é mantido. Cada item tem forma (sinal, entrada, financiamento, FGTS, consórcio, intermediária, parcelas, permuta, outro), valor em centavos, data prevista, banco/administradora e detalhe. Validação, totais e filtros em `src/lib/negociacoes/fluxo.ts` (com teste). A lista filtra por forma de pagamento (também afeta os resultados do mês), o detalhe mostra a soma × valor da proposta, o histórico registra as mudanças e a exportação CSV inclui as formas e o fluxo. O fluxo não é levado ao processo na conversão (o processo não tem esses campos) e não altera VGV nem comissão.

Conversão e perda são encerramentos definitivos nesta primeira versão. Cancelar posteriormente um processo não apaga a conversão comercial. Os cadastros de comprador, vendedor e imóvel do processo são criados a partir dos dados da negociação; não há associação automática por igualdade de nome/endereço com outros cadastros.

## Indicadores

- **Em andamento agora**: saldo atual; não representa o saldo histórico no fim do mês selecionado.
- **Novas no mês**: data de abertura.
- **Convertidas / perdidas no mês**: data do encerramento em America/Sao_Paulo, independentemente da abertura.
- **Taxa de conversão**: convertidas ÷ (convertidas + perdidas) no mês; sem encerramentos mostra traço.
- Valores são os valores de venda; não se confundem com comissões ou recebimentos.

Filtro por responsável afeta indicadores e lista; os cartões abrem os registros que compõem o indicador. **Ver todo o histórico** mostra também as negociações encerradas em outros meses. Responsáveis que foram desativados continuam no filtro histórico.

## Integridade e verificação

As duas tabelas têm RLS e somente leitura para usuários autenticados da operação de Vendas da empresa. Toda escrita passa pela sessão conferida na Server Action e por RPC `SECURITY INVOKER`, executável somente por `service_role`, com conferência adicional de autor e empresa. Eventos guardam retratos antes/depois e não podem ser editados pelo usuário. Atualização exige a versão lida no formulário; encerramento trava a linha e repetições devolvem o mesmo processo. Processo vinculado não pode ser apagado fisicamente: use seu fluxo de cancelamento/arquivamento para manter o histórico comercial.

As migrations já foram aplicadas no projeto Supabase Vitral com os mesmos números versionados no repositório, e os tipos foram regenerados. A interface só aparece após publicar este código. Não há cadastro real de demonstração.

Verificações: testes Vitest de datas, métricas e permissões; `scripts/negociacoes-seguranca.sql` usa dados fictícios e `ROLLBACK` para conferir escrita, RLS, isolamento, motivos de perda, etapas e conversão idempotente. A leitura paginada evita o limite padrão de 1.000 linhas nos indicadores. O resumo do Início é carregado em Suspense e informa falha de leitura sem transformar erro em contagem zero.
