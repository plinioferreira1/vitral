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
| 3 — UX/UI e navegação | Concluída |
| Entrega (PR) | Aberto: https://github.com/plinioferreira1/vitral/pull/102 (sem merge, sem deploy) |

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

### Etapa 3 — UX/UI e navegação das telas comerciais
- `ListaDocumentosAssinatura` com pesquisa sem acento, filtro por situação (com contagem), "selecionar todos" só dos exibidos e exclusão só do que está visível. Propostas de compra migradas para a mesma lista e os mesmos indicadores de Autorizações e Termos de visita.
- Cabeçalhos padronizados (`CabecalhoPagina` + botão primário padrão + "Como usar") em Vendas, Propostas e Novo processo.
- Novo processo: campos no padrão `INPUT_CLASS` (44 px), etapas com alvo maior, erro anunciado (`role="alert"`) e orientação para fechar vendas vindas de Negociações pelo botão próprio.
- Alternador Calendário/Quadro de Vendas e "Concluídos e cancelados" com alvo de toque de 44 px no celular.
- Menu: grupo Vendas na ordem do fluxo comercial (Visão geral → Negociações → Processos → Certidões → Termos de entrega → Fonte de Vendas), com teste; a faixa de atalhos segue a mesma ordem.
- Resumo de Negociações do Início com a mesma ordenação e frases da tela de Negociações.
- Acessibilidade: auditoria axe-core (WCAG 2 A/AA) nas telas novas → 0 violações após ajustar o token `--ink-muted` (#78716c → #736c67, 4,4:1 → 4,74:1; paleta do Financeiro intocada) e remover transparência dos contadores.

### Pedido extra (01/12/2026) — Financeiro › Extratos / Conciliação
Feito a pedido explícito da usuária, mesmo sendo tela da outra frente; só interface, sem mudar fluxo, ação de servidor ou regra de conciliação.
- Empresa, Categoria das despesas e Categoria das receitas (lote) e Empresa/Categoria da criação individual viraram campos com busca (`SelecaoPesquisavel`), com "Pesquisar empresa..." / "Pesquisar categoria...", teclado (↑/↓/Enter/Esc) e o mesmo nome de campo enviado ao servidor. Empresa continua obrigatória: o navegador bloqueia o envio sem escolha (`obrigatorio` agora valida o campo visível).
- Cores: débito/despesa em vermelho, crédito/receita em verde (lista do extrato, resumo da seleção, lançamentos em aberto e "Escolhido: X de Y"); saldo líquido verde/vermelho/neutro pelo sinal; saldos do banco e do Vitral em vermelho só quando negativos. O card "Diferença" manteve amarelo/verde (indica se fechou). Regra em `src/lib/cor-valor.ts` (com teste).
- Corrigido de passagem o erro de lint já existente na `main` neste arquivo (memoização do agrupamento por dia).
- Verificado: typecheck, 684 testes, build; prévia com dados fictícios (validação, teclado, cores, axe sem violações, celular sem rolagem lateral).

## Em andamento
- (nada)

## Próximas tarefas (sugeridas para a próxima sessão)
1. Revisar o PR em uma prévia da Vercel com dados reais (login de gestor e de supervisor de Vendas).
2. Decidir os campos de condições de pagamento / propostas (ver Bloqueios) e, com a frente de banco, criar a migração.
3. Página do processo (`/processos/[id]`): mesma revisão de UX (é grande e sensível; não tocada nesta rodada).
4. Responsáveis do Novo processo estão fixos no código ("Ricardo", "Jefté", "Plínio"): trocar por lista de usuários exige decidir a regra (quem pode ser responsável) — decisão comercial.

## Arquivos alterados
- `src/lib/negociacoes/regras.ts` (pesquisa, ordenação, datas, duplicidade, pendências, WhatsApp)
- `src/lib/negociacoes/historico.ts` (novo) e `src/lib/negociacoes/pesquisa.test.ts` (novo)
- `src/app/(app)/vendas/negociacoes/`: `page.tsx`, `[id]/page.tsx`, `formulario.tsx`, `actions.ts`, `actions.test.ts`, `dados.ts`, novos `lista.tsx`, `acompanhamento-rapido.tsx`, `aviso-duplicidade.tsx`, `situacao.tsx`
- `src/components/ui/selecao-pesquisavel.tsx` (novo, componente genérico)
- `src/lib/vendas/navegacao.ts` (novo); `src/app/(app)/vendas/page.tsx`, `src/app/(app)/certidoes/page.tsx` (só a faixa de navegação)
- `docs/negociacoes-vendas.md`, `docs/execucao-ux-comercial.md`, `AGENTS.md` (um item novo ao final)
- Etapa 3: `src/components/lista-documentos-assinatura.tsx`, `src/lib/documentos-lista.ts` (+teste), `src/app/(app)/propostas/page.tsx`, `autorizacoes/page.tsx`, `termos-visita/page.tsx`, `vendas/page.tsx`, `processos/novo/{page,form}.tsx`, `vendas/negociacoes/resumo.tsx`, `src/lib/menu.ts` (só o grupo Vendas) + teste, `src/app/globals.css` (um token)
- Etapa 2: `src/lib/ajuda/topicos.ts` (+teste), `src/lib/ajuda/trilhas.ts` (novo, +teste), `src/lib/ajuda/guias.ts` (novo guia), `src/components/central-ajuda.tsx`, `src/app/(app)/corretor/page.tsx`, `src/app/(app)/aprendizagem/actions.ts` (só o aviso de sucesso), `src/app/(app)/tutoriais/page.tsx`, cabeçalhos de `propostas`, `autorizacoes`, `termos-visita`, `selecao-imoveis`, `certidoes`, `vendas/negociacoes`

## Commits
- `feat(ui)`: seletor pesquisável genérico e navegação única de Vendas
- `feat(negociacoes)`: pesquisa, ordenação, ações rápidas e histórico legível
- `feat(ajuda)`: central organizada por assunto, trilha por permissões e ajuda contextual
- `feat(ux)`: listas de documentos com pesquisa e filtro; cabeçalhos padronizados em Vendas
- `style(vendas)`: novo processo no padrão visual e resumo de negociações coerente
- `feat(menu)`: grupo Vendas na ordem do fluxo comercial
- `fix(a11y)`: contraste do texto secundário e dos contadores de filtro
- `merge`: atualização com a `main` (16 commits de Financeiro/Locação, sem arquivos em comum)
- `docs`: convenções no AGENTS.md e este registro

## Testes executados
- Base (antes de alterar): `typecheck` ok; `npm test` 83 arquivos / 644 testes ok; `lint` 0 erros, 12 avisos já existentes.
- Etapa 1: `typecheck` ok; `npm test` 84 arquivos / 664 testes ok (+17 regras puras, +3 da ação rápida); `eslint` nos arquivos tocados sem avisos novos.
- Revisão visual com dados fictícios (rota temporária local, não versionada) em 1366 px e iPhone 13: sem rolagem horizontal no celular. Teste de teclado do seletor pesquisável (digitar + Enter escolhe o 1º resultado; sair sem escolher mantém o anterior) — corrigido um defeito encontrado nesse teste.
- Etapa 2: `typecheck` ok; `npm test` 85 arquivos / 671 testes ok; `eslint` sem avisos novos. Revisão visual da Central (dados reais dos guias fixos) em 1366 px e iPhone 13, sem rolagem horizontal.
- Etapa 3: `npm test` 86 arquivos / 676 testes ok; `typecheck` ok; `npm run build` ok (antes e depois de atualizar com a `main`).
- Verificação final (branch atualizada com a `main`): `typecheck` ok; `npm test` 676/676; `build` ok; `lint` 1 erro + 12 avisos, **todos em arquivos fora desta frente** — o erro (`Date.now` durante a renderização em `src/app/(app)/locacao/debitos/administradoras-sem-resposta/page.tsx`) veio da `main` atual; nenhum aviso ou erro nos arquivos alterados aqui.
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
- **Lint da `main` com erro** (frente Locação/débitos): `administradoras-sem-resposta/page.tsx:46` chama `Date.now()` na renderização. O workflow de verificação deve falhar também na `main` até a outra frente corrigir; não alterado aqui por estar fora do escopo.
- Envio forçado (`--force-with-lease`) foi bloqueado pelo ambiente; a atualização com a `main` foi feita por merge, sem reescrever o histórico publicado.
- **Migração sugerida (para revisão, não executada):** em `vendas_negociacoes`, campos de condições de pagamento (ex.: `entrada_centavos`, `usa_financiamento`, `usa_fgts`, `condicoes_pagamento text`) e, se desejado, tabela `vendas_negociacao_propostas` (valor, autor — comprador/vendedor —, data, situação) para registrar cada proposta/contraproposta. Exige alterar `vendas_negociacao_salvar` (frente de banco). Decisão comercial pendente: quais campos a equipe quer registrar.

## Pendências que dependem de decisão comercial
- Quais condições de pagamento devem ser campos próprios (ver acima).
