# VITRAL — Auditoria inicial de usabilidade no celular

Data: 01/12/2026 · Frente ChatGPT · Repositório `plinioferreira1/vitral`

## Objetivo e limites

Refinar **a identidade visual que já existe** (não fazer redesign). Inventário do repositório encontrou **112 páginas internas** em `src/app/(app)/`. Foi feita revisão estática do shell global, regras CSS mobile, componentes compartilhados e telas prioritárias de Vendas, Processos, Financeiro, Locação, Avaliações, Demandas e Departamento Pessoal. **Isso não é uma medição visual em aparelhos reais**: ainda é necessário testar com sessão autenticada no Safari iOS e Chrome Android, sobretudo telas extensas e fluxos de gravação. Nem todos os 112 arquivos foram inspecionados individualmente.

## O que a base já resolve corretamente

- `src/app/(app)/app-shell.tsx`: menu mobile em `<dialog>` nativo, botão de fechar com foco, rolagem de fundo bloqueada e área segura para barra inferior.
- `src/app/globals.css`: inputs de **16 px** abaixo de 768 px (evita zoom automático do Safari iOS), controles de formulário de 44 px e grade de cartões para lançamentos financeiros.
- `src/components/navegacao-contexto.tsx` / `navegacao-secoes.tsx`: links tocáveis de 44 px com rolagem horizontal *local*, sem extrapolar a página.
- `src/components/kanban-processos.tsx`: já existe uma interface mobile independente do drag and drop usado no computador.
- `src/components/lista-contratos-locacao.tsx` e `lista-financiamentos.tsx`: listagens por cartões, mais apropriadas ao celular.
- Negociações: listagem com cartões no celular entregue pela frente Claude no PR #102. **Não duplicar nem editar os arquivos reservados dessa frente**.
- Contratos de locação: quadro anual de 12 meses já possui rolagem **dentro da tabela**, com a coluna da conta fixa; deve permanecer assim pela necessidade de comparação mensal.

## Problemas confirmados no código e ajustes desta branch

| Área | Situação anterior | Ajuste | Resultado esperado |
|---|---|---|---|
| Central de Demandas / Kanban | Colunas de 310–330 px dispostas lateralmente inclusive no celular; necessidade de arrastar horizontalmente para localizar colaboradores | **Grupos expansíveis verticais por responsável** abaixo de 1024 px; primeiro grupo aberto. Quadro horizontal preservado no computador | Ver nome, total, vencidas e tarefas sem arrastar lateralmente |
| Central de Demandas / Filtros | Cinco filtros + busca ocupavam várias telas no celular | **Painel recolhível** no celular, com contagem de filtros ativos; formulário completo continua visível no computador | Ir direto às tarefas e abrir filtros quando necessário |
| Listas de Processos | `TabelaProcessos` requeria largura mínima de 820 px; arrastava lateralmente para comprador, prazo e status | **Cartões mobile** com imóvel, cliente, status, valor/banco ou vendedor, datas, atrasos, seleção e edição do SAN | Consultar e abrir processo sem zoom/rolagem lateral |
| Financeiro / Conciliação | Lote com quatro colunas a partir de 640 px, apertado em tablets | Grade de 1 coluna no celular, 2 em tablets e 4 somente em telas maiores; resumo e confirmação ocupam linha adequada | Evitar inputs comprimidos e botão difícil de alcançar |
| Vendas / Novo Termo de Entrega | Busca com `autoFocus` podia abrir o teclado imediatamente e `min-width: 240px` podia exceder viewport estreito | Removido foco automático e reduzida largura mínima abaixo de 640 px | Tela abre sem teclado involuntário e sem overflow |
| Financeiro / Cartão corporativo | Fatura com sete colunas exigia rolagem lateral no celular; ação de categorização era um ícone muito pequeno | Cartões mobile com categoria, valor, status, parcela e ação de 44 px; seletor de categoria pesquisável; importação com largura e altura limitadas à viewport | Categorização da fatura mais legível e utilizável com toque |
| Financeiro / Transferências | Lista de transferências com tabela mínima de 720 px exigia rolagem horizontal para ver origem, destino e excluir | Cartões no celular com origem → destino, data, valor e botão de exclusão com confirmação e alvo de toque maior | Ver transferências inteiras, sem deslizamento lateral |
| Financeiro / Editar lançamento | Barra fixa de salvar não tinha compensação da área inferior reservada do iPhone; botões eram menores que 44 px | `safe-area-inset-bottom` no rodapé e botões mínimos de 44 px | Preservar ações no rodapé sem sobrepor o indicador de início do iPhone |

Nenhum ajuste desta branch modifica RLS, banco, cálculos, ações comerciais, contratos ou lançamentos financeiros.

## Próxima rodada de revisão visual e operacional (não implementada nesta branch)

1. **P1 — Cartão corporativo:** validar em Safari iPhone e Chrome Android a nova lista por cartões, incluindo categorização com teclado aberto, centro de resultado e importação CSV. A tabela desktop permanece.
2. **P1 — Processo detalhado:** conferir navegação entre seções, ações fixas e edição ao alternar teclado aberto/orientação horizontal no Safari iOS.
3. **P1 — Locação e documentos:** testar quadro anual rolável, seleção de garantias, upload de anexos, comprovantes e formulário de ficha cadastral no celular.
4. **P1 — Financeiro:** testar importação OFX, escolha pesquisável, seleção em lote, revisão individual, anexos e recibos com teclado aberto; monitorar rolagem interna sem perder acesso ao botão de confirmação.
5. **P2 — Avaliações e formulários documentais:** verificar upload de comparáveis, geração de PDFs e prévias sem corte de conteúdo.
6. **P2 — Departamento Pessoal e Férias:** validar correção de ponto e ações Aprovar/Recusar com teclado aberto; `min-width: 160px` é usado em um campo de justificativa, com `flex-wrap` no contêiner.
7. **P2 — Notificações / pop-up:** testar altura com teclado, leitor de tela, botão fechar e múltiplos avisos. Som opcional fica **desligado por padrão**; não introduzir reprodução automática em mobile.
8. **P2 — Dispositivos reais:** executar fluxo completo em 320/375/390/430/768 px, Safari iPhone e Chrome Android, portrait/landscape, teclado e VoiceOver/TalkBack. Registrar largura da tela, rota, captura e passos de reprodução.

## Critérios de aceite

- Sem rolagem horizontal da **página** em 320 px; rolagem **local** deliberada permanece para tabelas anuais e comparações.
- Informações críticas (nome, status, prazo, valor, responsável) legíveis sem zoom.
- Ações primárias e campos principais com alvo de toque mínimo de 44 px e foco visível.
- Nenhum campo importante fica coberto pelo teclado virtual; modais cabem em `dvh` e podem rolar.
- Busca e filtros conservam os valores ao navegar; cartões levam ao mesmo destino e preservam as permissões da lista desktop.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` e deploy de prévia passam antes de integrar; confirmar uso autenticado quando disponível.

## Regra de colaboração

Frente Claude mantém `src/app/(app)/vendas/negociacoes/*`, `src/lib/negociacoes/*`, `src/lib/ajuda/*`, `src/components/central-ajuda.tsx`, `src/components/lista-documentos-assinatura.tsx` e `src/components/ui/selecao-pesquisavel.tsx`. Este PR não altera esses arquivos. Novos ajustes mobile devem se limitar ao mínimo necessário e ser revisados em PRs pequenos.


## Segunda rodada — Processos, Locação, Avisos e Departamento Pessoal

A revisão de código do primeiro ciclo foi seguida por mudanças conservadoras em componentes compartilhados (PR complementar).

| Área | Ajuste | Resultado esperado no celular |
|---|---|---|
| Processo / editar dados | `ModalEdicaoProcesso` aberto como contêiner flexível de altura `dvh`, cabeçalho fixo no modal e área de formulário rolável com `safe-area-inset-bottom`; ações de editar/excluir e salvar com no mínimo 44px | O formulário e o botão de salvar permanecem acessíveis em celular com teclado virtual e telas menores |
| Notificações / sino | Busca em 16px no celular; painel com limites de `dvh` e área segura; contexto e títulos deixam de ser truncados; links e ação limpar com alvo amplo e foco visível | Ler os avisos completos sem zoom automático nem perda do botão de fechamento |
| Resumo inicial | Diálogo adaptado às áreas seguras, título e demanda sem truncamento horizontal; ações empilhadas no celular; rolagem interna com contenção | Melhor leitura do pop-up inicial sem perder as ações quando houver muitos avisos |
| Documentos da Locação | Filtros com largura total no celular, botões Abrir/Baixar/Contrato em grade, metadados legíveis e botões de remoção do contrato maiores | Consultar, abrir e baixar documentos com o polegar, sem depender de zoom |
| Envio de documento | `try/catch/finally` para erros de rede, restauração de estado de envio, progresso em região `aria-live` | Quando falha a rede móvel, o formulário informa o erro e permite repetir |
| Contas do contrato de locação | Navegação entre anos e células do quadro anual com alvos de toque de 44px; a tabela continua horizontalmente rolável dentro do quadro | Reduzir toques acidentais sem perder a visão mensal comparativa |
| DP / ponto | Botões de mês com 44px; formulários de aprovação/recusa empilhados no celular, com motivo e ações sem largura mínima rígida | Aprovar ou recusar correções mesmo com teclado aberto em telas pequenas |

**Não foram alterados** ações financeiras, RPCs, banco, RLS, cron, permissões, política de documentos, cálculos de comissões, fluxo de Negociações da frente Claude ou identidade visual.

**Verificação ainda necessária:** prova visual e interação autenticada em Safari iPhone e Chrome Android; testar modal com teclado ativo, anexar PDF/imagem via arquivos/câmera, painel de notificações longo, ações de ponto, rolagem de 12 meses e leitores de tela. As alterações de UX se baseiam em inspeção de código, não em alegação de testes físicos realizados.

## Terceira rodada — Ficha do cliente, Avaliações e Anexos

- **Ficha cadastral pública** (`/cadastro/locacao/[token]`): etapas em indicador compacto e acessível a 320–430 px, sem largura mínima de 640 px; campos em 16 px no celular para evitar zoom no Safari; botões de navegação com toque de 44 px e largura total quando necessário. Etapas e regras de validação foram preservadas.
- **Documentos do cliente:** seleção de múltiplos arquivos com foco visível, progresso comunicado ao leitor de tela, botões Ver/Retirar com 44 px. Em lote, um erro de upload não desaparece quando os demais documentos terminam de enviar.
- **Assinatura na ficha:** captura do ponteiro durante o traço; identificação dos traços por ref para não depender de um estado React ainda não atualizado; botão Limpar adequado a toque. Validar assinatura em iPhone com dedo e caneta (sem alterar termos legais ou PDF).
- **Nova avaliação:** seleção de imóvel cadastrado por busca de endereço/região, reutilizando `SelecaoPesquisavel` existente (nenhuma implementação duplicada nem alterações no componente compartilhado).
- **Fotos e anexos da avaliação:** andamento por arquivo em lotes; erros de conexão com recuperação do botão; fallback para decodificação por imagem nativa caso `createImageBitmap` falhe no Safari; liberação de memória de bitmaps e URLs após conversão.
- **Avaliações / comparáveis e arquivos:** controles de subir/descer, incluir, editar, selecionar foto de capa e remover ampliados para alvos de toque de pelo menos 44 px; edição de legendas empilhada no celular.

**Sem mudanças** nas tabelas financeiras, RLS, RPC, dados de clientes, conversas comerciais do Claude, comissões, garantias, emissão de PDFs ou regras de assinatura e aprovação.

**Validação que falta:** executar no Safari iPhone e Chrome Android autenticados: preenchimento de campos e máscaras, assinatura por toque, seleção de documento por câmera/Arquivos, perda de rede durante envio múltiplo, criação de avaliação, upload de foto HEIC/JPG e edição de comparável. Testes automatizados de compilação/lint não substituem teste manual em dispositivos.
