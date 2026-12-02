# Auditoria de máscaras e usabilidade dos formulários — VITRAL
Data: 02/12/2026. Primeira etapa: inspeção estática de formulários prioritários do repositório. Não é certificação de todos os campos da aplicação nem teste físico de iOS/Android.

## Corrigido nesta etapa
- Seleção de imóveis: preço máximo (compra/aluguel), preço e condomínio de cada anúncio agora usam R$ e agrupamento de milhares/centavos brasileiros, preservando números reais para filtros/PDF.
- Avaliações: CPF/CNPJ do solicitante e proprietário; CEP com máscara 00000-000.
- Anexo de inadimplências: alvo de toque mínimo 44 px, progresso/erro acessíveis, fim garantido do indicador de envio em falha de rede e reenvio do mesmo arquivo.

## Máscaras existentes encontradas e mantidas
- Propostas: CPF do proponente e valores via CampoCPF/CampoMoeda.
- Negociações: telefone via CampoMascarado e valor via CampoMoeda.
- Financeiro: moeda e CPF/CNPJ/telefone por componentes especializados.
- Ficha pública de locação: CPF, CEP, telefone e moeda conforme tipo do campo.

## Pendências a verificar em próximas PRs
1. Números de área (m²), percentuais e margem de negociação da Avaliação: preservar valor decimal e restringir faixa sem arredondar inesperadamente.
2. Outros cadastros de cliente, fornecedor, contratos e processos que não usam componentes reutilizáveis: cruzar nome, tipo, máscara e validação servidor por formulário.
3. Validações de CPF/CNPJ, CEP e telefone devem ocorrer também no servidor quando exigidos; máscara sozinha não garante documento válido.
4. Acessibilidade mobile: testar câmera/galeria/anexo, foco, teclado virtual e assinaturas em Safari iOS e Chrome Android. Não se substitui o teste de dispositivo pela compilação.
5. Uniformizar os campos de moeda existentes gradualmente; alguns usam centavos progressivos, outros valor inteiro e vírgula. Não trocar sem revisar a semântica do respectivo formulário.

## Regras de implementação
- Manter datas ISO nos inputs nativos date, sem máscara de texto paralela.
- Usar formatação de apresentação pt-BR e valores numéricos validados ao persistir.
- Não aplicar máscara a campos livres, como contato que pode conter e-mail, sem verificar o uso.
- PRs pequenos com teste e deploy de prévia, sem alterações silenciosas no banco.
