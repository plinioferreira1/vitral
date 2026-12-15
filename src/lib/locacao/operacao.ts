import type { Database, Json } from "@/lib/database.types";
export type Operacao = Database["public"]["Tables"]["locacao_operacoes"]["Row"];
export const FLUXOS = {
 manutencao: { rotulo:"Manutenções", etapas:[["recebida","Recebidas"],["orcamento","Orçamentos"],["aprovacao","Aprovação"],["execucao","Em execução"],["concluida","Concluídas"],["cancelada","Canceladas"]] },
 seguro: { rotulo:"Seguro incêndio", etapas:[["cotacao","Em cotação"],["vigente","Vigentes"],["encerrado","Encerrados"],["cancelado","Cancelados"]] },
 reajuste: { rotulo:"Reajustes", etapas:[["conferir","A conferir"],["rascunho","Rascunho"],["comunicado","Comunicado"],["concluido","Concluído"],["dispensado","Dispensado"]] },
 renovacao: { rotulo:"Renovações", etapas:[["conferir","A conferir"],["rascunho","Rascunho"],["comunicado","Comunicado"],["concluido","Concluído"],["dispensado","Dispensado"]] },
 captacao: { rotulo:"Captações", etapas:[["recebida","Recebidas"],["documentacao","Documentação"],["administracao","Administração"],["pronto","Pronto para anúncio"],["anunciada","Anunciadas"],["cancelada","Canceladas"]] },
 nova_locacao: { rotulo:"Novas locações", etapas:[["interesse","Interesse"],["visita","Visita"],["analise","Análise cadastral"],["contrato","Contrato"],["chaves","Entrega de chaves"],["concluida","Concluídas"],["cancelada","Canceladas"]] },
 ocorrencia: { rotulo:"Ocorrências", etapas:[["registrada","Registradas"],["em_acompanhamento","Em acompanhamento"],["resolvida","Resolvidas"]] },
 portal: { rotulo:"Portais e métricas", etapas:[["registrado","Registrados"],["inativo","Inativos"]] },
} as const;
export type TipoOperacao = keyof typeof FLUXOS;
export function tipoValido(valor: unknown): valor is TipoOperacao { return typeof valor==="string" && Object.hasOwn(FLUXOS,valor); }
export function etapaValida(tipo: TipoOperacao, etapa: string) { return FLUXOS[tipo].etapas.some(([id])=>id===etapa); }
export function labelEtapa(tipo: string, estado: string) { return tipoValido(tipo) ? FLUXOS[tipo].etapas.find(([id])=>id===estado)?.[1] ?? estado : estado; }
export function campo(dados: Json, nome: string): string { if(!dados || typeof dados!=="object" || Array.isArray(dados))return ""; const v=dados[nome]; return typeof v==="string"||typeof v==="number"?String(v):""; }
export const uuidValido=(s:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export const moeda=(c:number)=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(c/100);
export const dataBR=(d:string|null)=>d?d.slice(0,10).split("-").reverse().join("/"):"—";
export function calcularReajuste(base:number, taxa:string):number|null {
 const n=taxa.trim().replace(",","."); if(!/^[+-]?\d{1,3}(\.\d{1,6})?$/.test(n)||!Number.isSafeInteger(base)||base<0||base>100000000000)return null;
 const p=Number(n); if(p<=-100||p>500)return null;
 const result=Math.round(base*(1+p/100));return Number.isSafeInteger(result)?result:null;
}
export function situacaoSeguro(inicio:string|null,fim:string|null,hoje:string,limite:string) {
 if(!inicio||!fim) return "Sem datas comprovadas";
 if(fim<hoje)return "Vencido";
 if(inicio>hoje)return "A iniciar";
 if(fim<=limite)return "Vence em breve";
 return "Vigente";
}
export const CAMPOS: Record<TipoOperacao,readonly { chave:string; label:string; tipo?:"number"|"date"|"url" }[]> = {
 manutencao:[{chave:"prestador",label:"Prestador responsável"},{chave:"contato",label:"Contato do prestador"},{chave:"pagador",label:"Responsabilidade pelo custo"},{chave:"autorizacao",label:"Autorizado por / evidência da aprovação"},{chave:"conclusao",label:"Data da conclusão",tipo:"date"}],
 seguro:[{chave:"seguradora",label:"Seguradora"},{chave:"apolice",label:"Número da apólice"},{chave:"premio",label:"Prêmio informado (R$)"},{chave:"pagador",label:"Responsável pelo pagamento"}],
 reajuste:[{chave:"indice",label:"Índice previsto no contrato"},{chave:"percentual",label:"Percentual acumulado (%)"},{chave:"base",label:"Aluguel base (R$, sem encargos)"},{chave:"conferencia",label:"Fonte do índice / conferência"}],
 renovacao:[{chave:"novo_fim",label:"Nova vigência proposta",tipo:"date"},{chave:"novo_valor",label:"Aluguel proposto (R$)"},{chave:"condicoes",label:"Condições da renovação"}],
 captacao:[{chave:"proprietario",label:"Proprietário"},{chave:"valor",label:"Aluguel pretendido (R$)"},{chave:"administracao",label:"Administração / condições"}],
 nova_locacao:[{chave:"interessado",label:"Interessado"},{chave:"contato",label:"Contato"},{chave:"garantia",label:"Garantia em análise"},{chave:"proximo",label:"Próximo passo"}],
 ocorrencia:[{chave:"categoria",label:"Categoria (vistoria, atendimento, cobrança etc.)"},{chave:"pessoa",label:"Pessoa envolvida"}],
 portal:[{chave:"portal",label:"Portal / origem"},{chave:"codigo",label:"Código do anúncio"},{chave:"url",label:"URL do anúncio",tipo:"url"},{chave:"visualizacoes",label:"Visualizações",tipo:"number"},{chave:"contatos",label:"Contatos",tipo:"number"},{chave:"visitas",label:"Visitas",tipo:"number"},{chave:"propostas",label:"Propostas",tipo:"number"}],
};
export function textoComunicado(o:Operacao) {
 if(o.tipo==="reajuste"){
  const base=Number(campo(o.dados,"base_centavos")), novo=Number(campo(o.dados,"novo_centavos"));
  if(!campo(o.dados,"base_centavos")||!campo(o.dados,"novo_centavos")||!campo(o.dados,"indice"))return "";
  return "Olá! Conforme a conferência do contrato referente a "+o.imovel_ref+", segue para análise o reajuste de aluguel previsto para "+dataBR(o.referencia)+".\n\nÍndice: "+campo(o.dados,"indice")+" ("+campo(o.dados,"percentual")+"%).\nAluguel base: "+moeda(base)+"\nCorreção: "+moeda(novo-base)+"\nNovo aluguel proposto: "+moeda(novo)+"\n\nEstamos à disposição para esclarecimentos.";
 }
 if(o.tipo==="renovacao") return "Olá! A vigência do contrato referente a "+o.imovel_ref+" encerra-se em "+dataBR(o.referencia)+". Gostaríamos de alinhar a renovação.\n\nNova vigência proposta: "+(campo(o.dados,"novo_fim")?dataBR(campo(o.dados,"novo_fim")):"a definir")+"\nAluguel proposto: "+(campo(o.dados,"novo_valor")||"a definir")+"\n"+campo(o.dados,"condicoes")+"\n\nAguardamos seu retorno.";
 return "";
}

/** Apenas livro de eventos declarados; nenhum movimento significa saldo desconhecido. */
export function saldoDeclarado(movimentos:readonly {tipo:string;valor_centavos:number}[]):number|null {
 if(!movimentos.length)return null;
 return movimentos.reduce((saldo,m)=>saldo+(["deposito","complemento","rendimento"].includes(m.tipo)?m.valor_centavos:["utilizacao","devolucao"].includes(m.tipo)?-m.valor_centavos:0),0);
}
