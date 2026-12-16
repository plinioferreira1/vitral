/**
 * Preenche o contrato de prestação de serviços (CPS) a partir da ficha cadastral
 * do proprietário (`fichas_cadastrais_proprietarios.dados`). Função pura: só
 * sugere os campos — o gestor confere tudo no gerador antes de emitir o PDF, e
 * nada é gravado (dados bancários vão apenas para o PDF).
 */
import type { Beneficiario, Imovel, ModalidadeCps, Pessoa } from "./montar";

type Dados = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export type CpsDaFicha = {
  contratante: Pessoa;
  imovel: Pick<Imovel, "endereco" | "matricula" | "inscricaoIptu">;
  aluguel: string;
  modalidade: ModalidadeCps | null;
  beneficiario: Beneficiario;
  /** Pontos que o gestor precisa completar ou conferir no gerador. */
  avisos: string[];
};

const MODALIDADE: Record<string, ModalidadeCps> = { Tradicional: "tradicional", Garantida: "garantida" };

export function cpsDaFichaProprietario(d: Dados): CpsDaFicha {
  const pj = s(d.tipo_pessoa) === "Pessoa jurídica";
  const casado = ["Casado(a)", "União estável"].includes(s(d.estado_civil));
  const estadoCivil = pj ? "" : [s(d.estado_civil), casado && s(d.regime_bens) ? `regime de ${s(d.regime_bens).toLowerCase()}` : ""].filter(Boolean).join(", ");
  const endereco = [s(d.endereco), s(d.cidade_uf), s(d.cep) && `CEP ${s(d.cep)}`].filter(Boolean).join(", ");
  const contratante: Pessoa = {
    nome: s(d.nome),
    cpf: pj ? s(d.cnpj) : s(d.cpf),
    rg: pj ? "" : s(d.rg),
    nacionalidade: pj ? "" : s(d.nacionalidade),
    profissao: pj ? "" : s(d.profissao),
    estadoCivil,
    email: s(d.email),
    endereco,
  };
  const agencia = s(d.agencia), conta = s(d.conta), tipo = s(d.tipo_conta);
  const agenciaConta = [agencia && `Ag. ${agencia}`, conta && `${tipo ? (tipo === "Corrente" ? "C/C" : tipo) + " " : ""}${conta}`].filter(Boolean).join(" / ");
  const beneficiario: Beneficiario = {
    nome: s(d.titular_conta) || contratante.nome,
    cpf: s(d.documento_titular) || contratante.cpf,
    percentual: "100%",
    banco: s(d.banco),
    agenciaConta,
    pix: s(d.pix),
  };
  const modalidade = MODALIDADE[s(d.modalidade_locacao)] ?? null;
  const avisos: string[] = [];
  if (pj) avisos.push(`Empresa: confira a qualificação do representante legal${s(d.representante) ? ` (${s(d.representante)}${s(d.cpf_representante) ? `, CPF ${s(d.cpf_representante)}` : ""})` : ""}.`);
  if (casado && s(d.conjuge)) avisos.push(`Cônjuge/companheiro(a) informado na ficha: ${s(d.conjuge)}${s(d.cpf_conjuge) ? ` (CPF ${s(d.cpf_conjuge)})` : ""}.`);
  if (!modalidade) avisos.push("A ficha não traz a modalidade de locação — confirme com o proprietário.");
  if (!s(d.valor_aluguel)) avisos.push("A ficha não traz o valor do aluguel — informe o aluguel inicial.");
  avisos.push("Complete cartório e área privativa do imóvel, que não constam na ficha.");
  return {
    contratante,
    imovel: { endereco: s(d.imovel), matricula: s(d.matricula), inscricaoIptu: s(d.inscricao_iptu) },
    aluguel: s(d.valor_aluguel).replace(/^R\$\s*/i, ""),
    modalidade,
    beneficiario,
    avisos,
  };
}
