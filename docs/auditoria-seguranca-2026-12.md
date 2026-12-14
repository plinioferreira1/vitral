# Auditoria de segurança — 14/12/2026

Revisão só de leitura do banco (Supabase), do código e das dependências, pedida pela direção depois de aparecerem cadastros de corretor desconhecidos em Usuários e acessos.

## Cadastros de corretor desconhecidos — origem
Não é invasão. "TAYLOR CORRETOR" e "TIAGO - INVICTA IMOBILIARIA" estão como **indicação** em um processo de financiamento cada um; "TIAGO", "ww" e "wwww" não estão em nenhum processo, comissão ou indicação. Todos vêm do campo **"Indicação"** do Novo processo de financiamento (`src/app/(app)/processos/novo/actions.ts`, `resolverOuCriar`): texto livre que **cria um cadastro de corretor** quando o nome digitado não existe. **Resolvido (14/12/2026):** o campo virou lista com busca + "Cadastrar novo" explícito (nomes como "ww" são recusados; nome já cadastrado é reaproveitado), o termo de visita deixou de criar corretor pelo nome da conta, e "TIAGO", "ww" e "wwww" foram removidos.

## O que está bem
- Todas as tabelas do `public` têm RLS. As 6 com RLS e sem política (`locacao_portal_senhas`, `links_assinatura_auditoria`, `demandas_*` de e-mail/push/resumo) ficam fechadas ao usuário e só o servidor as usa — intencional.
- Funções de acesso (`auth_tenant_id`, `usuario_pode_editar`, `usuario_tem_categoria`, `usuario_eh_gestor`) exigem conta **ativa**: conta desativada não lê nada, nem chamando a API direto.
- Cadastro de conta exige convite **no banco** (`handle_new_auth_user` recusa sem convite válido), não só na tela. Nenhum convite pendente.
- 10 contas, todas da equipe; 3 desativadas (Renato, Michele e a conta de teste "Plinio", corretor).
- Funções sensíveis (`add_member`, `atualizar_categorias_membro`, `registrar_recebimento_comissao`, `financeiro_*`, `debitos_atualizar_fluxo`, `gerenciar_link_assinatura`) conferem sessão e perfil.
- Funções abertas a visitante sem login: só as dos links públicos de assinatura/termo de visita e `convite_validar` (token aleatório) — intencional.
- Único bucket público: `avatars` (fotos de perfil). Os demais 12 são privados.
- Rotas `/api/cron/*` exigem `CRON_SECRET`; as demais rotas `/api` exigem login (o proxy redireciona quem não está logado). Cabeçalhos de proteção ativos. Nenhuma chave/senha no repositório.

## Corrigido neste PR
- **Next.js 16.2.12 → 16.5.1**: a versão anterior tinha falhas críticas/altas publicadas (execução remota na otimização de imagens, negação de serviço em Server Actions, vazamento/envenenamento de cache, SSRF). O Vitral usa `next/image` e Server Actions. `eslint-config-next` acompanha.
- **nodemailer 10.6.7** (falhas moderadas na leitura de endereços de e-mail) e correções compatíveis de dependências de build (`nanoid`, `source-map-js`, `postcss`, `sharp`). `npm audit --omit=dev`: 0 vulnerabilidades.

## Pendências (decisão ou acesso da direção)
1. **Proteção contra senhas vazadas** (Supabase Auth → Password security, "leaked password protection") está desligada; ligar no painel do Supabase (pode depender do plano).
2. ~~Campo "Indicação" que cria corretor e limpeza de "TIAGO", "ww", "wwww"~~ — resolvido em 14/12/2026.
3. ~~Plínio tem 3 cadastros de corretor ligados à mesma conta~~ — unificado em 14/12/2026 no cadastro "Plínio" (`84bb35db…`, o principal do painel de Resultados): comissões, processos, termos de visita e negociações de "Plinio" (`5e0f9b65…`) e "Plínio Ferreira" (`e515cb40…`) passaram para ele, sem mudar valores, e os dois foram removidos. O alias `5e0f9b65…` em `painel-sacra/dados.ts` ficou sem uso e é inofensivo.
4. Conta de teste "Plinio" (corretor, desativada): pode ser excluída do Auth se não for mais usada.
5. Ferramentas de teste (vitest/tinypool) com alertas — só desenvolvimento, não vão ao site; atualizar exige versão nova incompatível.
6. `/api/financeiro/relatorio-csv` não confere o login no próprio código (o proxy e o RLS já barram) e não neutraliza fórmulas de planilha (`=`, `+`, `-`, `@`) — reforço sugerido para a frente Financeiro.
7. CSP completo de scripts ainda não existe (já registrado no AGENTS.md).
