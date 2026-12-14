# Minhas vendas

Acesso do nível corretor em `/minhas-vendas` e `/minhas-vendas/[id]`, somente consulta. A gestão confirma `corretores.usuario_id` em Usuários e Acessos. Nenhum vínculo é criado automaticamente e nenhuma venda sem corretor é atribuída por inferência.

A RPC `public.minhas_vendas(uuid)` é SECURITY INVOKER, acessível apenas ao papel authenticated. O auxiliar em `vitral_private` retorna somente campos permitidos após verificar usuário ativo, nível corretor, empresa e vínculo do cadastro do corretor. Não são liberadas tabelas operacionais ao corretor. Categoria operacional eventualmente atribuída a ele não amplia o acesso.

O trigger de corretores impede mudanças de vínculo ou empresa por pessoas fora da gestão, inclusive chamadas diretas. A política impede corretores de alterar cadastros de corretores. O salvamento pela interface também usa o vínculo anterior para detectar concorrência.

A lista e o detalhe mostram identificação, imóvel, nomes de comprador/vendedor, responsável, prazo contratual, etapas/datas e publicações destinadas ao corretor. Não retornam comissões, valores internos, comentários, histórico bruto, dados pessoais completos ou anexos. Prazo de etapa e prazo contratual vencidos são situações distintas. Conta desativada ou corretor retirado do processo perde a leitura na consulta seguinte.

Atualizações da gestão são registros próprios em `processo_atualizacoes_corretor`, com autor e horário do servidor. Apenas diretor/gerente ativo da mesma empresa pode publicá-las. Não há edição/remoção pelo corretor. Não se copiam automaticamente observações internas.

Validação: testes de prazos/filtros em `src/lib/minhas-vendas.test.ts`; proteção do menu em `menu.test.ts`; teste integrado do banco em `scripts/minhas-vendas-seguranca.sql`. Este último cria dados fictícios dentro de uma transação e termina em ROLLBACK, verificando isolamento de duas contas, IDs de terceiros e outra empresa, ausência de campos internos, bloqueio de edição, vínculo direto, publicação por corretor, conta desativada, revogação após mudança e acesso anônimo.

A migração `20261007124508_acompanhamento_corretor.sql` já foi aplicada pelo conector e tem a mesma versão do histórico remoto; o workflow não deve reaplicá-la.

## Comissões da gerência (dez/2026)

Aba extra de `/minhas-vendas` (`?aba=gerencia`), **só para o nível gerente**, pedida pela direção: o gerente recebe comissão em vendas e financiamentos de toda a equipe, inclusive nas que não são dele como corretor. Só leitura, sem mudança no banco: o nível gerente já lê `comissoes` e `financeiro_comissoes_financiamento` pela RLS.

- **Vendas:** comissões em que o beneficiário é um cadastro de corretor ligado à conta (`corretores.usuario_id`) ou um beneficiário externo marcado pela pessoa na própria tela (a empresa pela qual recebe). A primeira marcação é uma sugestão (externo com o primeiro e o último nome da conta) que a pessoa confirma ou muda; nunca é usada para dar acesso. Totais em centavos, canceladas fora. Regras em `src/lib/comissoes-gerencia.ts` (com teste).
- **Financiamentos:** a parte da pessoa pelas mesmas regras de "Meus financiamentos" (`partesDaPessoa`), com link para o detalhe por operação.
- A aba de corretor ("Minhas comissões") e a RPC `minhas_vendas` não mudam.
