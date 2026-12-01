# Execução — Frente de UX e Operação Comercial (Claude)

Branch: `feature/ux-comercial-vitral` (criada a partir da `main` em 01/12/2026, commit base `5997c76`).
Escopo: Negociações, operação comercial de Vendas, Onboarding e Ajuda, UX/UI dos módulos comerciais, navegação, responsividade, acessibilidade e padronização visual.
Fora do escopo (frente ChatGPT): Financeiro/conciliação, comissões, RLS/segurança, autenticação/permissões, Zoho, e-mails/CRON, documentos da Locação, migrações estruturais.

> Como retomar: leia este arquivo e `git log --oneline main..feature/ux-comercial-vitral`; continue pelo primeiro item de **Próximas tarefas**. Antes de integrar, confira se a `main` avançou (`git fetch origin main`).

## Situação geral

| Etapa | Situação |
|---|---|
| 1 — Negociações | Concluída |
| 2 — Onboarding e Ajuda | Concluída |
| 3 — UX/UI e navegação | Próxima |
| Entrega (PR) | Pendente |

## Atividades concluídas

### Etapa 1 — Negociações (`/vendas/negociacoes`)
- Auditoria do módulo: lista em cartões sem pesquisa nem ordenação, corretor não aparecia, formulário único de 13 campos, sem ação rápida de acompanhamento, histórico só com "Edição"/"Cadastro" (sem dizer o que mudou), nenhuma proteção contra cadastro duplicado, conversão sem confirmação.
- Pesquisa sem acento (cliente, imóvel, SAN, telefone, vendedor, próxima ação, corretor, responsável), filtros de situação/responsável/corretor e ordenação.
- Lista em tabela (computador) e cartões (celular), com corretor e responsável visíveis, WhatsApp, situação do próximo contato ("Atrasado há N dias", "Hoje", "Amanhã"…).
- Ações rápidas: reagendar (Amanhã/+3/+7) na lista; "Registrar próximo passo" no detalhe. Nova Server Action `registrarAcompanhamento` reaproveita a RPC `vendas_negociacao_salvar` com controle de versão (sem migração).
- Formulário em seções, corretor com pesquisa (`SelecaoPesquisavel`), dicas do que é exigido para fechar, aviso de possível duplicidade (SAN ou cliente + imóvel) sem bloquear.
- Detalhe: resumo, checklist do que falta para fechar (espelha as exigências já feitas pelo banco), confirmação antes de converter/perder, histórico com "antes → depois" e evolução do valor (propostas/contrapropostas) lidos dos retratos já gravados.
- Navegação de Vendas unificada (`NAVEGACAO_VENDAS`: Processos de venda, Negociações, Certidões) em Vendas, Negociações e Certidões.
- Critérios de venda assinada, VGV, comissões e conversão **não foram alterados**.

### Etapa 2 — Onboarding e Ajuda (`/corretor`, `/tutoriais`)
- Auditoria: a central já havia sido unificada (PR #59) — não foi criada outra. Pontos encontrados: tópicos sem agrupamento visual, sem contagem por assunto, tutoriais do banco podiam repetir guias fixos, trilha por nível fixo (supervisor/gerente via genérica, com links que a pessoa podia não ter), nenhuma indicação do próximo passo, botão "Refazer" ambíguo, marcar etapa sem retorno visual, ajuda contextual (`LinkAjuda`) usada só em Documentos da Locação, gestão de tutoriais com botões de 28 px sem rótulo e exclusão sem confirmação.
- Biblioteca agrupada por assunto (com "Ver só …"), contagem por assunto nos filtros, pesquisa pode vir no endereço (`/corretor?q=…`).
- `semDuplicados`: título repetido aparece uma só vez (o guia fixo prevalece, para não quebrar links `#slug` já enviados); `/tutoriais` aponta quais tutoriais estão ocultos por repetição.
- Trilha montada pelas permissões reais (`montarTrilha`, `src/lib/ajuda/trilhas.ts`, com teste) — só mostra telas que a pessoa pode abrir.
- Onboarding: "Próximo passo" destacado, "Desmarcar" no lugar de "Refazer", aviso de sucesso ao marcar, e quando tudo está concluído a seção fica recolhida e a biblioteca sobe para o topo.
- Novo guia "Negociações: do primeiro contato ao processo de venda" (slug `como-usar-negociacoes`).
- Link "Como usar" nas telas comerciais: Negociações, Certidões (Lista de CND), Autorizações e Propostas (validade do link), Termos de visita (regras da ficha), Seleção de imóveis.
- `/tutoriais`: rótulos acessíveis, botões de 44 px, edição que cabe no celular, confirmação antes de remover, atalho para ver a Central.

## Em andamento
- (nada)

## Próximas tarefas
1. Etapa 3 — telas comerciais: `/vendas`, `/propostas`, `/autorizacoes`, `/termos-visita`, `/certidoes`, `/minhas-vendas` (somente UI).
2. Verificação final, PR para `main`.

## Arquivos alterados
- `src/lib/negociacoes/regras.ts` (pesquisa, ordenação, datas, duplicidade, pendências, WhatsApp)
- `src/lib/negociacoes/historico.ts` (novo) e `src/lib/negociacoes/pesquisa.test.ts` (novo)
- `src/app/(app)/vendas/negociacoes/`: `page.tsx`, `[id]/page.tsx`, `formulario.tsx`, `actions.ts`, `actions.test.ts`, `dados.ts`, novos `lista.tsx`, `acompanhamento-rapido.tsx`, `aviso-duplicidade.tsx`, `situacao.tsx`
- `src/components/ui/selecao-pesquisavel.tsx` (novo, componente genérico)
- `src/lib/vendas/navegacao.ts` (novo); `src/app/(app)/vendas/page.tsx`, `src/app/(app)/certidoes/page.tsx` (só a faixa de navegação)
- `docs/negociacoes-vendas.md`, `docs/execucao-ux-comercial.md`
- Etapa 2: `src/lib/ajuda/topicos.ts` (+teste), `src/lib/ajuda/trilhas.ts` (novo, +teste), `src/lib/ajuda/guias.ts` (novo guia), `src/components/central-ajuda.tsx`, `src/app/(app)/corretor/page.tsx`, `src/app/(app)/aprendizagem/actions.ts` (só o aviso de sucesso), `src/app/(app)/tutoriais/page.tsx`, cabeçalhos de `propostas`, `autorizacoes`, `termos-visita`, `selecao-imoveis`, `certidoes`, `vendas/negociacoes`

## Commits
(ver `git log` — atualizado a cada etapa)

## Testes executados
- Base (antes de alterar): `typecheck` ok; `npm test` 83 arquivos / 644 testes ok; `lint` 0 erros, 12 avisos já existentes.
- Etapa 1: `typecheck` ok; `npm test` 84 arquivos / 664 testes ok (+17 regras puras, +3 da ação rápida); `eslint` nos arquivos tocados sem avisos novos.
- Revisão visual com dados fictícios (rota temporária local, não versionada) em 1366 px e iPhone 13: sem rolagem horizontal no celular. Teste de teclado do seletor pesquisável (digitar + Enter escolhe o 1º resultado; sair sem escolher mantém o anterior) — corrigido um defeito encontrado nesse teste.
- Etapa 2: `typecheck` ok; `npm test` 85 arquivos / 671 testes ok; `eslint` sem avisos novos. Revisão visual da Central (dados reais dos guias fixos) em 1366 px e iPhone 13, sem rolagem horizontal.
- Não foi possível testar contra o banco real (sem credenciais do Supabase nesta sessão, por decisão do briefing).

## Problemas encontrados
- Seletor pesquisável escolhia "A definir" ao apertar Enter após pesquisar — corrigido antes do commit.
- Formulários com Server Action limpam os campos quando o servidor recusa a gravação (comportamento do React 19). Mitigado com validações do próprio navegador (obrigatórios, limites de data) e aviso de duplicidade antes do envio. Solução completa exigiria trocar o padrão de formulário de todo o sistema — não feito.

## Decisões técnicas
- Nenhuma migração: tudo usa colunas, RPCs e eventos já existentes.
- Ação rápida grava pela mesma RPC do formulário, com a versão (`atualizado_em`) lida na tela.
- Duplicidade só avisa (não bloqueia): há casos legítimos (dois compradores para o mesmo imóvel).
- Filtro de corretor também afeta os resultados do mês, como o de responsável; a pesquisa só afeta a lista.

## Bloqueios e dependências
- **Migração sugerida (para revisão, não executada):** em `vendas_negociacoes`, campos de condições de pagamento (ex.: `entrada_centavos`, `usa_financiamento`, `usa_fgts`, `condicoes_pagamento text`) e, se desejado, tabela `vendas_negociacao_propostas` (valor, autor — comprador/vendedor —, data, situação) para registrar cada proposta/contraproposta. Exige alterar `vendas_negociacao_salvar` (frente de banco). Decisão comercial pendente: quais campos a equipe quer registrar.

## Pendências que dependem de decisão comercial
- Quais condições de pagamento devem ser campos próprios (ver acima).
