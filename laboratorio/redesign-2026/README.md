# Laboratório VITRAL — Refinamento de Interface 2026

Prévia isolada, construída para refinar a interface existente sem reformular a identidade visual. Usa os mesmos tokens-base do VITRAL (`--background`, `--surface`, `--ink`, `--brand`) e dados fictícios; não substitui nenhuma tela no live.

## Escopo

- Painel inicial com resumo de pendências e tarefas
- Central de Notificações: filtros Todas, Não lidas, Vencidas, Hoje, Novas; pesquisa e marcação de leitura
- Pop-up inicial agrupando as prioridades e com ações diretas
- Preferências de alertas com som discreto opcional (Web Audio gerado localmente)
- Visão financeira simplificada, distinguindo recebido, previsto e pendências
- Ajustes de tipografia, espaçamento e cores alinhados aos padrões atuais, preservando a navegação e a linguagem visual
- Sem alterações no financeiro live nem no pop-up real durante a revisão visual

## Segurança e isolamento

Este protótipo contém **somente dados fictícios**. Não se conecta ao Supabase, não envia e-mails, não modifica saldos e não possui ações de produção.
Sua implantação é apenas uma **prévia** no projeto Vercel vitral-laboratorio; não substitui a URL oficial do laboratório.
O som é desligado por padrão. Pode ser testado por clique no painel de Preferências.

## Validação pendente

- Conferir experiência no navegador mobile e desktop
- Validar fluxos de teclado, foco e acessibilidade antes da integração
- Revisar composição dos avisos a partir dos dados reais com RLS e somente do usuário
- Adicionar agrupamento por processo, marcação individual e retenção de histórico
- Confirmar a identidade visual e componentes com o design do sistema atual
- Evitar conflito com a branch de UX comercial mantida pelo Claude

## Publicação

Não integrar à main nem ao VITRAL live até aprovação visual e testes funcionais.
