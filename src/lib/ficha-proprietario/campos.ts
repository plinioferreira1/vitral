import { cpfValido } from "@/lib/ficha-locacao/campos";

export const DECLARACAO_PROPRIETARIO = "Declaro que as informações e documentos apresentados são verdadeiros e que os dados bancários indicados são destinados aos repasses da administração deste imóvel. Autorizo a SACRA Netimóveis a utilizar os dados e documentos para cadastro, conferência e preparação do contrato de administração de locação. Esta ficha não substitui o contrato de administração nem autoriza, por si só, movimentações financeiras.";

/** Apresentação do serviço de administração mostrada ao proprietário antes de
 * escolher a modalidade (texto da direção, dez/2026). */
export const APRESENTACAO_LOCACAO = {
  processo: [
    "Nosso processo é simples: fazemos a avaliação gratuita do imóvel e cuidamos da divulgação, da seleção dos interessados e da análise necessária para buscar uma locação segura e rentável.",
    "Também acompanhamos a gestão do contrato para que você tenha mais tranquilidade durante todo o processo. E, se houver alguma intercorrência, contamos com o apoio de um corpo jurídico.",
  ],
  taxaLocacao: "Equivale a 100% do primeiro aluguel. Esse valor cobre a vistoria, a divulgação do imóvel, as fotos profissionais, a consulta dos interessados aos órgãos de proteção ao crédito, a análise jurídica e a elaboração dos documentos.",
  taxaAdministracao: "O valor varia conforme a modalidade de locação escolhida:",
} as const;

export const MODALIDADES_LOCACAO = [
  { valor: "Tradicional", descricao: "O aluguel é repassado ao proprietário em até 5 dias úteis após o pagamento pelo inquilino. Em caso de inadimplência, o repasse depende do pagamento pelo inquilino." },
  { valor: "Garantida", descricao: "O aluguel é repassado em até 1 dia após o vencimento, mesmo que o inquilino esteja inadimplente. Assim, você recebe o valor na data prevista." },
] as const;

export const TIPOS_CONTA_IMOVEL = [
  { chave: "neoenergia", rotulo: "Neoenergia — energia elétrica" },
  { chave: "caesb", rotulo: "Caesb — água e esgoto" },
  { chave: "condominio", rotulo: "Condomínio" },
  { chave: "gas", rotulo: "Gás" },
  { chave: "iptu", rotulo: "IPTU / TLP" },
] as const;

/** Documento oficial com foto (RG, CNH ou outro) do proprietário — ou do
 * representante legal, quando for empresa. Frente e verso em arquivos separados;
 * CNH digital em PDF vai inteira na "frente". */
export const TIPOS_DOCUMENTO_PROPRIETARIO = [
  { chave: "documento_frente", rotulo: "Documento com foto — frente" },
  { chave: "documento_verso", rotulo: "Documento com foto — verso" },
] as const;

/** Todos os anexos aceitos na ficha: documento com foto + contas do imóvel. */
export const TIPOS_ANEXO_PROPRIETARIO = [...TIPOS_DOCUMENTO_PROPRIETARIO, ...TIPOS_CONTA_IMOVEL] as const;

export function rotuloAnexo(tipo: string) {
  return TIPOS_ANEXO_PROPRIETARIO.find(t => t.chave === tipo)?.rotulo ?? "um anexo";
}

export const MIMES_CONTAS = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
export const LIMITE_CONTA = 10 * 1024 * 1024;
export const BUCKET_PROPRIETARIOS = "fichas-proprietarios";
export type ContaAnexa = { tipo: string; nome: string; mime: string; tamanho: number };
export type DadosProprietario = Record<string, string>;
type Campo = { chave: string; rotulo: string; tipo?: "text" | "date" | "tel" | "email"; opcoes?: readonly string[]; opcional?: boolean; largo?: boolean; quando?: (dados: DadosProprietario) => boolean };

const casado = (d: DadosProprietario) => ["Casado(a)", "União estável"].includes(d.estado_civil);
const pj = (d: DadosProprietario) => d.tipo_pessoa === "Pessoa jurídica";

export const ETAPAS_PROPRIETARIO: { titulo: string; descricao: string; campos: Campo[] }[] = [
  { titulo: "Proprietário", descricao: "Dados de identificação para a administração do imóvel.", campos: [
    { chave: "tipo_pessoa", rotulo: "Tipo de pessoa", opcoes: ["Pessoa física", "Pessoa jurídica"], largo: true },
    { chave: "nome", rotulo: "Nome completo / razão social", largo: true },
    { chave: "cpf", rotulo: "CPF", quando: d => !pj(d) },
    { chave: "cnpj", rotulo: "CNPJ", quando: pj },
    { chave: "representante", rotulo: "Representante legal", quando: pj },
    { chave: "cpf_representante", rotulo: "CPF do representante", quando: pj },
    { chave: "rg", rotulo: "RG e órgão emissor / UF", quando: d => !pj(d) },
    { chave: "nascimento", rotulo: "Data de nascimento", tipo: "date", quando: d => !pj(d) },
    { chave: "nacionalidade", rotulo: "Nacionalidade", quando: d => !pj(d) },
    { chave: "profissao", rotulo: "Profissão", quando: d => !pj(d) },
    { chave: "estado_civil", rotulo: "Estado civil", opcoes: ["Solteiro(a)", "Casado(a)", "União estável", "Divorciado(a)", "Viúvo(a)"], quando: d => !pj(d) },
    { chave: "regime_bens", rotulo: "Regime de bens", opcoes: ["Comunhão parcial", "Comunhão universal", "Separação de bens", "Participação final nos aquestos", "Outro / a informar"], quando: d => !pj(d) && casado(d) },
    { chave: "conjuge", rotulo: "Nome do cônjuge / companheiro(a)", quando: d => !pj(d) && casado(d) },
    { chave: "cpf_conjuge", rotulo: "CPF do cônjuge / companheiro(a)", quando: d => !pj(d) && casado(d), opcional: true },
    { chave: "endereco", rotulo: "Endereço residencial / sede completo", largo: true },
    { chave: "cep", rotulo: "CEP" },
    { chave: "cidade_uf", rotulo: "Cidade / UF" },
    { chave: "telefone", rotulo: "Telefone / WhatsApp", tipo: "tel" },
    { chave: "email", rotulo: "E-mail", tipo: "email" },
  ]},
  { titulo: "Imóvel", descricao: "Identifique o imóvel a ser captado para locação.", campos: [
    { chave: "imovel", rotulo: "Endereço completo do imóvel", largo: true },
    { chave: "tipo_imovel", rotulo: "Tipo de imóvel", opcoes: ["Apartamento", "Casa", "Kitnet", "Sala comercial", "Loja", "Galpão", "Outro"] },
    { chave: "finalidade", rotulo: "Finalidade", opcoes: ["Residencial", "Comercial"] },
    { chave: "matricula", rotulo: "Matrícula / cartório", opcional: true },
    { chave: "inscricao_iptu", rotulo: "Inscrição do IPTU", opcional: true },
    { chave: "valor_aluguel", rotulo: "Valor de aluguel pretendido (R$)", opcional: true },
    { chave: "situacao", rotulo: "Situação do imóvel", opcoes: ["Desocupado", "Ocupado", "Em preparação"] },
    { chave: "observacoes", rotulo: "Observações sobre o imóvel", opcional: true, largo: true },
    { chave: "modalidade_locacao", rotulo: "Modalidade de locação", opcoes: MODALIDADES_LOCACAO.map(m => m.valor), largo: true },
  ]},
  { titulo: "Repasse", descricao: "Informe a conta que deverá receber os repasses após a conferência da equipe.", campos: [
    { chave: "titular_conta", rotulo: "Titular da conta", largo: true },
    { chave: "documento_titular", rotulo: "CPF / CNPJ do titular" },
    { chave: "banco", rotulo: "Banco" },
    { chave: "agencia", rotulo: "Agência (com dígito, se aplicável)" },
    { chave: "conta", rotulo: "Conta com dígito" },
    { chave: "tipo_conta", rotulo: "Tipo de conta", opcoes: ["Corrente", "Poupança", "Pagamento"] },
    { chave: "pix", rotulo: "Chave Pix", opcional: true, largo: true },
  ]},
];

export function camposVisiveis(etapa: number, dados: DadosProprietario) {
  return (ETAPAS_PROPRIETARIO[etapa]?.campos ?? []).filter(c => !c.quando || c.quando(dados));
}

function documentoValido(v: string) {
  const digitos = v.replace(/\D/g, "");
  // Não rejeita CNPJ alfanumérico: a equipe confirma o documento na conferência.
  const cnpj = v.toUpperCase().replace(/[.\/\-\s]/g, "");
  return cpfValido(digitos) || /^[A-Z0-9]{12}\d{2}$/.test(cnpj);
}

export function validarDadosProprietario(entrada: unknown, etapa?: number) {
  const raw = entrada && typeof entrada === "object" ? entrada as Record<string, unknown> : {};
  const dados: DadosProprietario = {};
  const erros: string[] = [];
  // A lista é única para tela, validação, visualização e PDF; descarta chaves externas.
  for (const s of ETAPAS_PROPRIETARIO) {
    for (const c of s.campos) {
      const v = raw[c.chave];
      if (typeof v === "string") dados[c.chave] = v.trim();
    }
  }
  for (let i = 0; i < ETAPAS_PROPRIETARIO.length; i++) {
    for (const c of ETAPAS_PROPRIETARIO[i].campos) {
      if (c.quando && !c.quando(dados)) { delete dados[c.chave]; continue; }
      if (etapa !== undefined && etapa !== i) continue;
      const v = dados[c.chave] || "";
      if (!v) { if (!c.opcional) erros.push(c.rotulo); continue; }
      if (v.length > 500 || (c.opcoes && !c.opcoes.includes(v)) ||
        (c.tipo === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) ||
        (c.tipo === "tel" && (v.replace(/\D/g, "").length < 10 || v.replace(/\D/g, "").length > 15)) ||
        (c.tipo === "date" && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(Date.parse(v)))) ||
        (c.chave.startsWith("cpf") && !cpfValido(v)) ||
        (c.chave === "cnpj" && !/^[A-Z0-9]{12}\d{2}$/.test(v.toUpperCase().replace(/[.\/\-\s]/g, ""))) ||
        (c.chave === "documento_titular" && !documentoValido(v))) erros.push(c.rotulo);
    }
  }
  return { dados, erros };
}

/**
 * Validação do servidor. Fichas abertas antes de 16/12/2026 (tela antiga, sem o
 * campo de modalidade) ainda podem ser concluídas: sem a modalidade, o restante
 * é validado normalmente e a ficha chega sem ela, para a equipe confirmar com o
 * proprietário. Valor informado continua tendo de ser Tradicional ou Garantida.
 */
export function validarDadosProprietarioServidor(raw: unknown) {
  const entrada = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const semModalidade = !(typeof entrada.modalidade_locacao === "string" && entrada.modalidade_locacao.trim());
  const r = validarDadosProprietario(semModalidade ? { ...entrada, modalidade_locacao: MODALIDADES_LOCACAO[0].valor } : entrada);
  if (semModalidade) delete r.dados.modalidade_locacao;
  return r;
}

export function validarContas(entrada: unknown): ContaAnexa[] | null {
  if (!Array.isArray(entrada) || entrada.length > TIPOS_ANEXO_PROPRIETARIO.length) return null;
  const ids = new Set<string>();
  const docs: ContaAnexa[] = [];
  for (const d of entrada) {
    if (!d || typeof d !== "object" || !TIPOS_ANEXO_PROPRIETARIO.some(t => t.chave === d.tipo) || ids.has(d.tipo) ||
      typeof d.nome !== "string" || !d.nome.trim() || d.nome.length > 255 || typeof d.mime !== "string" ||
      !MIMES_CONTAS.some(m => m === d.mime) || !Number.isInteger(d.tamanho) || d.tamanho < 1 || d.tamanho > LIMITE_CONTA) return null;
    ids.add(d.tipo);
    docs.push({ tipo: d.tipo, nome: d.nome.replace(/[\r\n]/g, " ").trim(), mime: d.mime, tamanho: d.tamanho });
  }
  return docs.sort((a,b) => a.tipo.localeCompare(b.tipo));
}

export function nomeObjetoConta(doc: ContaAnexa) {
  const ext = doc.mime === "application/pdf" ? "pdf" : doc.mime === "image/jpeg" ? "jpg" : doc.mime === "image/png" ? "png" : "webp";
  return doc.tipo + "." + ext;
}
