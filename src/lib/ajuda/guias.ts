import type { Topico } from "./topicos";

/** Guias, modelos e documentos fixos da Central de ajuda (antes em materiais-corretor.tsx). */

const INFORMACOES_INTERNAS_LOCACAO = `INFORMAÇÕES INTERNAS DO IMÓVEL — LOCAÇÃO

DISPONÍVEL A PARTIR DE: ____________________

* Aluguel é negociável? ( ) S ( ) N – Piso aceito: R$ __________

CONTAS DE CONSUMO

* Água: ( ) Individualizada ( ) No condomínio
* Luz: ( ) Individualizada ( ) No condomínio
* Gás: ( ) Canalizado individualizado ( ) Canalizado incluso no condomínio ( ) Botijão

REGRAS DO IMÓVEL

* Aceita pet? ( ) Sim ( ) Não – Restrições (porte, quantidade): __________
* Pode instalar ar-condicionado? ( ) Sim ( ) Não – Já tem ponto/dreno? ( ) Sim ( ) Não
* Vagas: ___ ( ) Coberta ( ) Descoberta`;

const MENSAGEM_PORTEIRO = `Olá! Sou [seu nome], corretor(a) na Sacra Netimóveis (CRECI [seu CRECI]), e gostaria de propor uma parceria que pode trazer benefícios pra todos.

Atuamos na compra, venda e locação de imóveis, e tenho clientes interessados em apartamentos nesse condomínio e região.

Caso você consiga me indicar o contato de algum proprietário que esteja vendendo ou alugando — mesmo que já esteja sendo trabalhado por corretor de outra imobiliária — posso realizar a captação e conduzir a negociação. Em caso de negócio fechado, acertamos uma comissão pela indicação.

O que acha de conversarmos melhor sobre essa possibilidade?

[seu telefone]
[seu e-mail]`;

const MENSAGEM_IMOVEL_SEGURO = `Olá, [nome do proprietário], boa tarde!

Gostaria de incluir o seu imóvel [endereço], no Programa Imóvel Seguro do DF Imóveis, para que ele tenha maior visibilidade no portal.

Ao realizar uma pesquisa no site, o(a) senhor(a) poderá notar que os imóveis com o selo Imóvel Seguro aparecem com destaque e nas primeiras posições dos resultados.

Para obtenção desse selo, é necessário que a documentação do imóvel seja enviada ao cartório, confirmando que está tudo regular. Isso também facilita e agiliza o processo de venda quando surgir uma proposta.

As despesas desse procedimento serão inteiramente por nossa conta.

Por gentileza, poderia me enviar os seguintes documentos?
• Foto do RG e CPF (ou CNH) dos proprietários
• Certidão de casamento ou de nascimento
• Número do IPTU
• Número da matrícula do imóvel

Desde já, agradeço a sua colaboração!

Atenciosamente,
[seu nome]`;


const RELATORIO_PROPRIETARIOS = `Prezado [Nome do Proprietário],

Gostaríamos de expressar nossa sincera gratidão pela confiança depositada na Sacra Imóveis Netimóveis para a venda do seu imóvel. É uma honra trabalhar ao seu lado e fazer parte deste importante processo.

Reforçamos que, ao contar com a rede Netimoveis, composta por mais de 28 imobiliárias e mais de 200 corretores dedicados, estamos potencializando a visibilidade e as oportunidades de venda do seu imóvel, garantindo que ele alcance o maior número possível de interessados.

O trabalho em rede e parceria é essencial para o sucesso de vendas no mercado imobiliário, e com a colaboração de todos esses profissionais, temos ainda mais confiança de que conseguiremos alcançar o resultado que você espera e com a segurança necessária para um bom negócio.

Somos gestores do seu imóvel e de seus interesses. Também atendemos todos os profissionais do mercado imobiliário de modo a garantir uma venda rápida e segura.

Estamos à disposição para quaisquer dúvidas ou necessidades que surjam ao longo deste processo.

Atenciosamente,

[NOME DO CORRETOR]
Corretor de Imóveis
SACRA Netimóveis`;

const AVISO_ANUNCIO =
  "(Os preços e informações poderão sofrer mudanças sem aviso prévio. Por este motivo, solicitamos a confirmação com nossos consultores.)";

const ANUNCIO_MODELO_1 = `TÍTULO:

Descrição do Imóvel:

Imóvel composto por:
-  m2 de área privativa
-  quartos, sendo  suíte(s)
-  vaga(s) de garagem
- 

(Condomínio com:  )

ÁREA DE LAZER COMPLETA com:
- Nº de torres:
- 
- 
- 

${AVISO_ANUNCIO}`;

const ANUNCIO_MODELO_2 = `DESCRIÇÃO:

Composição do imóvel:
-  quartos
-  suíte(s)
- Cozinha:
- Sala:
- Área de serviço:
-  vaga(s) de garagem
- 

Localização:

Condomínio com:
- 
- 
- 

AGENDE SUA VISITA!

${AVISO_ANUNCIO}`;

const INTRO_ANUNCIO = "Use as principais características do imóvel, pois os portais têm limite de caracteres.";

const SAN_APARTAMENTO = `INFORMAÇÕES INTERNAS APARTAMENTO

MODELO DE APARTAMENTO / SALA COMERCIAL / KITNET:

OCUPADO ( ) PROPRIETÁRIO ( ) INQUILINO ( ) VAZIO

PQ DA VENDA:

TOPA TROCA?

( ) NAS ( ) POE ( ) PERP:

FACHADA:

PILOTIS:

POSIÇÃO DO BLOCO NA QD/RUA:

VISTA PARA:

TX EXTRA? ( ) S ( ) N – MOTIVO:

SALDO DEVEDOR ( ) S ( ) N:

VAZADO ( ) S ( ) N

IPTU ( ) RES ( ) COM

HABITE-SE ( ) S ( ) N –

REFORMA RECENTE ( ) S ( ) N:

ALGUMA OBS NA DOCUMENTAÇÃO?

O QUE TORNA MINHA CAPTAÇÃO ATRATIVA?

O QUE SERIA UMA PROPOSTA VIÁVEL PARA FECHAMENTO?`;

const SAN_CASAS = `INFORMAÇÕES INTERNAS CASAS E SOBRADOS

OCUPADO ( ) PROPRIETÁRIO ( ) INQUILINO ( ) VAZIO

PQ DA VENDA:

TOPA TROCA? ( ) S ( ) N INFORME:

POSIÇÃO DA CASA NA QD/RUA –

SALDO DEVEDOR ( ) S ( ) N:

ESTADO DO TELHADO:

NR CX D’ÁGUA / TAMANHO:

AQUECIMENTO SOLAR ( ) S ( ) N:

POÇO ARTESIANO ( ) S ( ) N:

( ) LAJE ( ) FORRO:

HABITE-SE ( ) S ( ) N

ÁREA VERDE ( ) S ( ) N – TAMANHO: m² - Privativa ( ) S ( ) N

LOTE – ( ) PLANO ( ) EM ACLIVE ( ) EM DECLIVE

REFORMA RECENTE ( ) S ( ) N – DETALHAR:

ALGUMA OBS NA DOCUMENTAÇÃO?

O QUE TORNA MINHA CAPTAÇÃO ATRATIVA?

O QUE SERIA UMA PROPOSTA VIÁVEL PARA FECHAMENTO?`;

const SAN_LOTE = `INFORMAÇÕES LOTES E TERRENOS NO SAN

PQ DA VENDA:

TOPA TROCA? ( ) S ( ) N INFORME:

POSIÇÃO DO LOTE NA QD/RUA/CONDOMÍNIO –

LOTE COMERCIAL ( ) S ( ) N – POTENCIAL CONSTRUTIVO

LOTE COMERCIAL – INFORME DESTINAÇÃO (NGB)

TEVE ALTERAÇÃO DE ODIR ou ONALT ( ) S ( ) N

SE EM CONDOMÍNIO:

COND REGULAR ( ) S ( ) N - ( ) ÁREA PÚBL ( ) ÁREA PART

SE IRREGULAR - STATUS DE REGULARIZAÇÃO:

FORMADO ( ) S ( ) N – ESPECIFIQUE:

QUANTOS LOTES ( ) QUANTAS CASAS ( )

MATRÍCULA INDIVIDUAL ( ) S ( ) N

TX EXTRA? ( ) S ( ) N – MOTIVO:

VALOR TX -

NR DE TXS?

INFORME A INFRAESTRUTURA DISPONÍVEL:

SALDO DEVEDOR ( ) S ( ) N

VALOR

BANCO

POÇO ARTESIANO ( ) S ( ) N – REGULAR ( ) S ( ) N

HÁ CAIXA D’ÁGUA COLETIVA

ÁREA VERDE ( ) S ( ) N - TAMANHO m² - Privativa ( ) S ( ) N

LOTE – ( ) PLANO ( ) EM ACLIVE ( ) EM DECLIVE

ALGUMA OBS NA DOCUMENTAÇÃO?

O QUE TORNA MINHA CAPTAÇÃO ATRATIVA?

O QUE SERIA UMA PROPOSTA VIÁVEL PARA FECHAMENTO?`;

const SAN_VAGA = `INFORMAÇÕES INTERNAS VAGA DE GARAGEM NO SAN

VAGA DE GARAGEM – CONJUNTO DE VAGAS DE GARAGEM

OCUPADO ( ) PROPRIETÁRIO ( ) INQUILINO ( ) VAZIO

SE LOCADO? VALOR R$ INQUILINO FICA? ( ) S ( ) N

PQ DA VENDA:

TOPA TROCA? ( ) S ( ) N

TROCA POR:

FACHADA:
( ) Nova ( ) Antiga ( ) Obras

PILOTIS
( ) Nova ( ) Antiga ( ) Obras

POSIÇÃO DO BLOCO NA QD/RUA

TX EXTRA? ( ) S ( ) N – MOTIVO:

VALOR TX -

NR DE TXS?

HABITE-SE ( ) S ( ) N

ALGUMA OBS NA DOCUMENTAÇÃO?

O QUE TORNA MINHA CAPTAÇÃO ATRATIVA?

O QUE SERIA UMA PROPOSTA VIÁVEL PARA FECHAMENTO?`;

const INTRO_SAN = "Copie, cole no campo de informações internas do SAN e preencha.";

export const GUIAS_FIXOS: Topico[] = [
  {
    slug: "instalar-o-vitral-no-celular",
    assunto: "Primeiros passos",
    tipo: "passo-a-passo",
    titulo: "Instalar o VITRAL no celular",
    descricao: "Coloque o VITRAL na tela inicial do iPhone ou Android e use como aplicativo, sem baixar nada da loja.",
    corpo: {
      tipo: "definicoes",
      itens: [
        { termo: "iPhone", texto: "Abra vitral.sacraimoveis.com.br no Safari (precisa ser o Safari). Toque no botão Compartilhar (quadrado com a seta para cima), role e toque em \"Adicionar à Tela de Início\". Confirme o nome VITRAL e toque em \"Adicionar\"." },
        { termo: "Android", texto: "Abra vitral.sacraimoveis.com.br no Chrome. Toque nos três pontinhos no canto de cima e em \"Instalar app\" (em alguns aparelhos aparece \"Adicionar à tela inicial\"). Confirme em \"Instalar\"." },
        { termo: "Depois de instalar", texto: "Abra sempre pelo ícone do VITRAL na tela inicial: ele abre em tela cheia, já no Início. Faça login uma vez e ele lembra. As atualizações chegam sozinhas, sem precisar reinstalar." },
        { termo: "Notificações", texto: "Com o app instalado, abra Demandas e toque em \"Ativar notificações\" para receber aviso de nova tarefa ou atualização. No iPhone, as notificações só funcionam pelo app instalado na tela inicial." },
        { termo: "Sem internet", texto: "O VITRAL precisa de internet para mostrar os dados. Sem conexão, o app mostra um aviso com o botão \"Tentar de novo\"." },
      ],
    },
  },
  {
    slug: "passo-a-passo-de-captacao",
    assunto: "Captação",
    tipo: "passo-a-passo",
    titulo: "Passo a passo de captação",
    descricao: "Do primeiro contato com o proprietário até os anúncios nos portais.",
    corpo: {
      tipo: "lista",
      ordenada: true,
      itens: [
        "Identificar o imóvel a captar.",
        "Obter o contato do proprietário (e-móvel, portaria ou indicação).",
        "Verificar se o imóvel já não está no SAN.",
        "Entrar em contato com o proprietário e apresentar os nossos serviços: fazemos parte de uma rede com dezenas de imobiliárias e centenas de corretores; gestão direta pelo(a) corretor(a); divulgação em plataformas, sites e redes sociais; avaliação gratuita; consultoria imobiliária; material de marketing profissional; patrocínio e destaque nos portais; visitas só com horário marcado e uso de propé; corpo jurídico de apoio; cuidamos de contrato, financiamento e cartório.",
        "Subir a pré-captação no SAN.",
        "Agendar uma visita pra apresentar a avaliação e pegar a Autorização de Venda assinada.",
        "Fazer fotos com o celular pra já subir no SAN, até as fotos profissionais ficarem prontas.",
        "Subir o imóvel no SAN com todos os dados (inclusive matrícula e IPTU) e a Autorização de Venda assinada.",
        "Agendar as fotos e vídeos profissionais.",
        "Com o material pronto, substituir as fotos e solicitar subir os anúncios nos portais.",
        "Enviar os links dos anúncios ao proprietário.",
        "A cada 15 dias, dar feedback ao proprietário sobre buscas e visitas — pra caso precise ajustar o valor.",
        "A cada visita, pegar a ficha de visita assinada e preenchida corretamente.",
        "Subir as visitas no SAN em até 24 horas.",
      ],
    },
  },
  {
    slug: "10-formas-de-captar-imovel",
    assunto: "Captação",
    tipo: "guia",
    titulo: "10 formas de captar imóvel",
    descricao: "Ideias para encontrar proprietários e novos imóveis.",
    corpo: {
      tipo: "lista",
      ordenada: true,
      itens: [
        "Criar uma rede de relacionamento intencional — se relacione com clientes em potencial no dia a dia (academia, escola dos filhos, etc.) e ofereça soluções.",
        "Porta a porta (PAP) — visitas presenciais em bairros estratégicos, conversando direto com proprietários.",
        "Anúncios online e redes sociais — portais como OLX e e-móvel pra achar imóveis à venda por particulares, e anúncios patrocinados focados em captar proprietários.",
        "Parcerias com outros corretores — dividir captações e vendas pra ampliar o alcance.",
        "Indicações de clientes — peça indicação de amigos e familiares, e ofereça vantagens a quem indicar um imóvel que vire negócio.",
        "WhatsApp e e-mail marketing — base de contatos organizada, com envios periódicos, status, listas de transmissão e follow up.",
        "Marketing de conteúdo e SEO — conteúdo relevante nas redes sobre como vender ou precificar um imóvel.",
        "Relacionamento com síndicos e administradoras — podem indicar proprietários interessados em vender ou alugar.",
        "Eventos e feiras imobiliárias — ou ações em bairros com grande oferta de imóveis, oferecendo avaliação gratuita.",
        "Divulgação em jornais e revistas locais.",
        "Placas de \"Vende-se\"/\"Aluga-se\" e faixas — ainda muito eficaz.",
      ],
    },
  },
  {
    slug: "passo-a-passo-do-processo-de-venda",
    assunto: "Vendas",
    tipo: "passo-a-passo",
    titulo: "Passo a passo do processo de venda (pra explicar pro cliente)",
    descricao: "Do contrato à posse, na ordem em que acontece.",
    intro:
      "O cliente muitas vezes não sabe o passo a passo e fica ansioso — isso atrapalha o processo. Uma negociação precisa ser explicada. O passo a passo pode mudar conforme o contrato.",
    corpo: {
      tipo: "lista",
      ordenada: true,
      itens: [
        "Contrato de compra e venda enviado pra conferência.",
        "Averbações pendentes na matrícula do imóvel, se houver.",
        "Assinatura do contrato (online ou presencial).",
        "Pagamento do sinal.",
        "Envio da documentação de compradores e vendedores pro banco financiador.",
        "Avaliação do imóvel feita pelo banco.",
        "Processo de financiamento — auxílio e consultoria em tudo que for solicitado.",
        "Escritura enviada pra conferência.",
        "Agendamento da assinatura da escritura (na imobiliária ou no cartório).",
        "Assinatura da escritura.",
        "Escritura enviada pra registro no cartório, com número de protocolo gerado.",
        "Pagamento da baixa de alienação do imóvel, se houver.",
        "Registro realizado (em até 15 dias) — buscamos no cartório e levamos ao banco.",
        "Banco faz o pagamento do financiamento aos vendedores (em até 7 dias).",
        "Posse do imóvel (em até 30 dias), mediante assinatura do Termo de Entrega de Chaves, com cálculo de IPTU, condomínio e demais contas proporcionais.",
        "Auxílio na troca de titularidade de IPTU, água, luz e condomínio pro nome do comprador.",
      ],
    },
  },
  {
    slug: "como-usar-negociacoes",
    assunto: "Vendas",
    tipo: "passo-a-passo",
    titulo: "Negociações: do primeiro contato ao processo de venda",
    descricao: "Cadastrar, acompanhar propostas e fechar a venda em Vendas → Negociações.",
    corpo: {
      tipo: "lista",
      ordenada: true,
      itens: [
        "Abra Vendas → Negociações. No topo aparecem os contatos atrasados, os de hoje e as negociações sem próximo contato: comece por eles.",
        "Para cadastrar, clique em \"Nova negociação\". Só cliente, imóvel, responsável e data de abertura são obrigatórios; o resto pode ser completado depois. Se aparecer o aviso de negociação parecida, abra a existente antes de salvar para não duplicar.",
        "A cada proposta ou contraproposta, atualize o valor em \"Editar dados\". O histórico mostra a evolução do valor e o que mudou em cada gravação.",
        "Em \"Fluxo de pagamento\", registre como o comprador vai pagar (sinal, entrada, financiamento com o banco, FGTS, parcelas…). A soma é comparada com o valor da proposta, e a lista de negociações pode ser filtrada pela forma de pagamento.",
        "Depois de cada contato, use \"Registrar próximo passo\" (ou os botões Amanhã, +3 dias e +7 dias da lista) para anotar o que fazer e quando.",
        "Use a pesquisa para achar por cliente, imóvel, código SAN, telefone, vendedor ou corretor, e os filtros de situação, responsável e corretor.",
        "Para fechar a venda, preencha o vendedor e um valor maior que zero, salve, escolha o modelo de venda e clique em \"Fechar venda e criar processo\". O processo é criado com os dados da negociação.",
        "Se o negócio não acontecer, registre a perda com o motivo. A negociação continua no histórico e nos resultados do mês.",
      ],
    },
  },
  {
    slug: "gerenciar-link-de-assinatura",
    assunto: "Vendas",
    tipo: "passo-a-passo",
    titulo: "Gerenciar link de assinatura (validade e revogação)",
    descricao: "Autorização de venda, carta proposta, termo de entrega e termo de visita. Só gerentes e diretores.",
    corpo: {
      tipo: "lista",
      ordenada: true,
      itens: [
        "Abra o documento e vá até a parte de Assinaturas.",
        "Ao lado de quem ainda não assinou, clique em \"Gerenciar link\".",
        "Para dar um prazo, escolha a data e a hora (horário de Brasília) e clique em \"Salvar validade\". Depois disso o link deixa de abrir o documento.",
        "Para desativar o link na hora (enviado à pessoa errada, proposta desistida), clique em \"Revogar link\" e confirme. A revogação não pode ser desfeita.",
        "Link vencido ou revogado aparece com a etiqueta \"Link vencido\" ou \"Link revogado\" e não pode mais ser copiado nem enviado.",
        "Assinaturas já feitas nunca são alteradas: o documento assinado continua valendo.",
      ],
    },
  },
  {
    slug: "documentos-dos-contratos-de-locacao",
    assunto: "Locação",
    tipo: "passo-a-passo",
    titulo: "Documentos dos contratos de locação",
    descricao: "Anexar, encontrar e baixar contrato, aditivo, vistoria, termo e seguro incêndio.",
    corpo: {
      tipo: "lista",
      ordenada: true,
      itens: [
        "Abra o contrato em Locação → Contratos e vá até \"Documentos\".",
        "Clique em \"Anexar documento\", escolha o tipo (Contrato, Aditivo, Vistoria, Termo, Seguro Incêndio ou Outro) e, se quiser, a data e um complemento (ex.: 2º aditivo, vistoria de saída).",
        "Escolha o arquivo (PDF ou imagem, até 15 MB), espere aparecer \"Anexado\" e clique em \"Salvar documento\".",
        "O nome é montado sozinho: tipo — número do contrato — endereço — data. Não precisa renomear o arquivo antes.",
        "Para achar um documento de qualquer contrato, use Locação → Documentos: busque por endereço, condomínio, unidade, locatário ou número e filtre por tipo.",
        "\"Abrir\" mostra o arquivo; \"Baixar\" salva com o nome padronizado.",
        "Na mesma tela aparecem os contratos ativos com endereço, condomínio ou unidade faltando — vale completar o cadastro.",
      ],
    },
  },
  {
    slug: "informacoes-internas-do-imovel-locacao",
    assunto: "Locação",
    tipo: "mensagem",
    titulo: "Informações internas do imóvel para locação",
    descricao: "Roteiro para levantar com o proprietário: disponibilidade, piso do aluguel, contas de consumo, pet, ar-condicionado e vagas. Copie, marque com X e guarde com a captação.",
    corpo: { tipo: "mensagem", texto: INFORMACOES_INTERNAS_LOCACAO },
  },
  {
    slug: "selecao-de-imoveis-para-cliente",
    assunto: "Vendas",
    tipo: "passo-a-passo",
    titulo: "Seleção de imóveis para o cliente (PDF)",
    descricao: "Pesquisar nos portais, juntar os anúncios escolhidos e enviar uma apresentação no papel da Sacra.",
    corpo: {
      tipo: "lista",
      ordenada: true,
      itens: [
        "Abra Ferramentas → Seleção de imóveis para cliente.",
        "Preencha o perfil: nome do cliente, comprar ou alugar, tipo, região, valor máximo, área, quartos, vagas e se vai financiar.",
        "Clique no portal desejado: abre uma pesquisa com esse perfil em outra aba.",
        "Para cada imóvel escolhido, clique em \"Adicionar anúncio\", cole o link e confira título, endereço, preço, área, quartos e vagas.",
        "Se o mesmo imóvel aparecer duas vezes (mesmo link, ou mesmo endereço com preço e área parecidos), ele fica em amarelo e sai do PDF. Anúncios fora do perfil recebem um aviso.",
        "Escreva uma mensagem de abertura, se quiser, e clique em \"Gerar PDF\". Cada imóvel sai com o link \"Ver anúncio\".",
        "A seleção fica guardada só no seu navegador até você começar outra.",
      ],
    },
  },
  {
    slug: "glossario-tipos-de-propriedade",
    assunto: "Vendas",
    tipo: "guia",
    titulo: "Glossário: tipos de propriedade",
    descricao: "Cessão de direitos, escritura pública, escriturado e sem habite-se.",
    corpo: {
      tipo: "definicoes",
      itens: [
        {
          termo: "Cessão de direitos",
          texto:
            "Não equivale à propriedade registrada em cartório. Geralmente tem IPTU da área toda, e tem cadeia dominial (o histórico completo de quem teve os direitos ou a propriedade do imóvel ao longo do tempo, até chegar ao cedente atual). Não tem ITBI nem registro.",
        },
        {
          termo: "Escritura pública de cessão de direitos",
          texto:
            "Quando o imóvel já possui IPTU desmembrado (inscrição imobiliária própria perante a Receita do DF), a situação costuma ser mais favorável. É feita por escritura pública, assinada em cartório, mas não é registrada. Não aceita financiamento, não tem ITBI nem registro.",
        },
        {
          termo: "Escriturado",
          texto:
            "Tem escritura de compra e venda registrada em cartório. Aceita financiamento (às vezes FGTS, se não foi utilizado nos últimos 2 anos) e consórcio. Tem ITBI e registro.",
        },
        {
          termo: "Escriturado, mas sem habite-se",
          texto:
            "Só o lote é escriturado, a casa não tem habite-se. Aceita financiamento apenas do lote. Tem ITBI e registro do lote.",
        },
      ],
    },
  },
  {
    slug: "regras-ficha-de-visita",
    assunto: "Vendas",
    tipo: "guia",
    titulo: "Regras pra pegar ficha de visita",
    descricao: "De quem pegar, de quem nunca pegar e que dados pedir.",
    corpo: {
      tipo: "lista",
      ordenada: false,
      itens: [
        "Pega ficha de visita de cliente comprador seu (seu lead, ou lead repassado pra você) em qualquer imóvel que você levar — seja da rede, captação sua, ou de outra imobiliária/corretor.",
        "Nunca pega ficha de visita de cliente de colega da rede Netimóveis ou da Sacra, mesmo levando numa captação sua.",
        "Pega ficha de visita do cliente comprador de colega de outra imobiliária/corretor parceiro (quando ele estiver levando numa captação sua), mas só o nome do cliente com os dados do corretor — corretor e cliente dele assinam.",
        "Nunca peça CPF ou telefone do cliente de outra pessoa, e nunca passe os seus.",
      ],
    },
  },
  {
    slug: "lista-de-cnd-na-venda",
    assunto: "Vendas",
    tipo: "guia",
    titulo: "Lista de CND pra conferência na venda (certidões dos vendedores)",
    descricao: "As certidões negativas que conferimos dos vendedores.",
    corpo: {
      tipo: "lista",
      ordenada: true,
      itens: [
        "Certidão Negativa — TRT 10ª Região",
        "Certidão Negativa — Receita Federal",
        "Certidão Negativa — GDF",
        "Certidão Negativa de Débitos Trabalhistas — CNDT",
      ],
    },
  },
  {
    slug: "links-troca-de-titularidade-e-iptu",
    assunto: "Links úteis",
    tipo: "links",
    titulo: "Links úteis (troca de titularidade e IPTU)",
    descricao: "Água, luz e IPTU: onde pedir a troca para o comprador.",
    corpo: {
      tipo: "links",
      itens: [
        { rotulo: "CAESB — Portal de Serviços (água)", href: "https://caesb.df.gov.br/portal-servicos/" },
        {
          rotulo: "Agência Net Fazenda-DF (IPTU)",
          href: "https://www2.agencianet.fazenda.df.gov.br/Atendimento/SAC#/Cadastrar?codAssunto=2&codTipoAtendimento=0",
        },
        { rotulo: "Copaenergia — troca de titularidade", href: "https://mi.copaenergia.com.br/wps/portal/mi/troca-titularidade-cliente" },
        {
          rotulo: "Neoenergia Brasília — troca de titularidade",
          href: "https://www.neoenergia.com/web/brasilia/seu-negocio/troca-de-titularidade",
        },
      ],
    },
  },
  {
    slug: "mensagem-indicacao-porteiro-sindico",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Mensagem: pedido de indicação — porteiro/síndico",
    descricao: "Para propor parceria a porteiros e síndicos.",
    corpo: { tipo: "mensagem", texto: MENSAGEM_PORTEIRO },
  },
  {
    slug: "mensagem-programa-imovel-seguro",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Mensagem: convite pro Programa Imóvel Seguro",
    descricao: "Para pedir ao proprietário os documentos do selo do DF Imóveis.",
    corpo: { tipo: "mensagem", texto: MENSAGEM_IMOVEL_SEGURO },
  },
  {
    slug: "ficha-de-captacao",
    assunto: "Modelos e documentos",
    tipo: "documento",
    titulo: "Ficha de Captação",
    descricao: "Modelo em Word para preencher na captação.",
    corpo: { tipo: "download", href: "/materiais/ficha-de-captacao.docx", formato: ".docx" },
  },
  {
    slug: "carta-proposta-de-compra",
    assunto: "Modelos e documentos",
    tipo: "documento",
    titulo: "Carta de Proposta de Compra",
    descricao: "Modelo em Word da proposta do comprador.",
    corpo: { tipo: "download", href: "/materiais/carta-proposta-compra-modelo.docx", formato: ".docx" },
  },
  {
    slug: "relatorio-para-proprietarios",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Relatório para Proprietários",
    descricao: "Texto de agradecimento e retorno ao proprietário.",
    corpo: { tipo: "mensagem", texto: RELATORIO_PROPRIETARIOS },
  },
  {
    slug: "texto-de-anuncio-modelo-1",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Texto de anúncio — modelo 1",
    descricao: "Roteiro com título, descrição, composição e área de lazer.",
    intro: INTRO_ANUNCIO,
    corpo: { tipo: "mensagem", texto: ANUNCIO_MODELO_1 },
  },
  {
    slug: "texto-de-anuncio-modelo-2",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Texto de anúncio — modelo 2",
    descricao: "Roteiro com composição, localização e itens do condomínio.",
    intro: INTRO_ANUNCIO,
    corpo: { tipo: "mensagem", texto: ANUNCIO_MODELO_2 },
  },
  {
    slug: "informacoes-internas-san-apartamento",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Informações internas no SAN — apartamento",
    descricao: "Também para sala comercial e kitnet.",
    intro: INTRO_SAN,
    corpo: { tipo: "mensagem", texto: SAN_APARTAMENTO },
  },
  {
    slug: "informacoes-internas-san-casas",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Informações internas no SAN — casas e sobrados",
    descricao: "Roteiro das perguntas internas para casas e sobrados.",
    intro: INTRO_SAN,
    corpo: { tipo: "mensagem", texto: SAN_CASAS },
  },
  {
    slug: "informacoes-internas-san-lote-terreno",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Informações internas no SAN — lote e terreno",
    descricao: "Inclui condomínio, regularização e infraestrutura.",
    intro: INTRO_SAN,
    corpo: { tipo: "mensagem", texto: SAN_LOTE },
  },
  {
    slug: "informacoes-internas-san-vaga-garagem",
    assunto: "Modelos e documentos",
    tipo: "mensagem",
    titulo: "Informações internas no SAN — vaga de garagem",
    descricao: "Vaga avulsa ou conjunto de vagas.",
    intro: INTRO_SAN,
    corpo: { tipo: "mensagem", texto: SAN_VAGA },
  },
];
