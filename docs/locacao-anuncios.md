# Anúncios de locação e feedback semanal

Cadastro manual por imóvel e registros de segunda a domingo. Visualizações opcionais; métricas sem registro não são tratadas como zero. O feedback é um rascunho copiável, sem envio automático. O marcador de envio é manual e volta a pendente se as métricas forem alteradas.

As duas tabelas novas usam RLS por empresa e categoria de Locação, com escrita limitada aos usuários que podem editar. Não há exclusão via Data API. A versão da migration corresponde à aplicada no Supabase.

Os tipos das duas tabelas novas foram extraídos sem alterações do resultado completo do gerador oficial do Supabase; o restante do arquivo mantém a geração anterior porque o gerador atual passou a emitir `NonNullable<Json>` e eliminou refinamentos de tipos históricos, causando erros em módulos não relacionados. Uma atualização integral desses tipos e a adequação dos consumidores devem ser tratadas em revisão própria.
