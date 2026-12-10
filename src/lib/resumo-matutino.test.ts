import { describe, expect, it } from "vitest";
import { montarHtmlResumoMatutino, type ResumoMatutino } from "./resumo-matutino";
import { montarResumoProcessos } from "./resumo-processos";

const dados: ResumoMatutino = {
  dia:"2026-11-25", nome:"Gestor Teste",
  financeiro:{
    saldo:1500.5,
    pagarHoje:[{id:"1",tipo:"despesa",descricao:"Condomínio",vencimento:"2026-11-25",valor:300}],
    receberHoje:[],
    vencidos:[{id:"2",tipo:"receita",descricao:"Aluguel em atraso",vencimento:"2026-11-20",valor:800}]
  },
  demandas:{
    hoje:[{id:"123",titulo:"Assinar <contrato>",prazo:"2026-11-25",prioridade:"urgente"}],
    vencidas:[],outras:[]
  },
  processos:{
    processosEmAndamento:1,atrasadas:[],hoje:[],proximos:[],
    prazosContrato:[{processoId:"456",imovel:"Casa Exemplo",categoria:"venda",data:"2026-12-10",dias:15}]
  },
  vendas:[{processo_id:"456",titulo:"Contrato termina em 15 dias",mensagem:"Prazo final em breve"}]
};

describe("resumo matutino unificado",()=>{
  it("inclui os quatro relatórios numa única mensagem",()=>{
    const html=montarHtmlResumoMatutino(dados);
    for (const secao of ["Financeiro","Minhas demandas","Processos e prazos","Lembretes de vendas"])
      expect(html).toContain(secao);
    expect(html.replace(/\u00a0/g, " ")).toContain("R$ 1.500,50");
    expect(html).toContain("Condomínio");
    expect(html).toContain("Casa Exemplo");
  });
  it("escapa conteúdo de usuário sem criar markup arbitrário",()=>{
    const html=montarHtmlResumoMatutino(dados);
    expect(html).toContain("&lt;contrato&gt;");
    expect(html).not.toContain("<contrato>");
  });
  it("distingue conta vencida de recebimento vencido",()=>{
    const html=montarHtmlResumoMatutino(dados);
    expect(html).toContain("Recebimentos vencidos:");
    expect(html).toContain("Despesas vencidas:");
  });
  it("mantém registro como etapa, mas só lista atraso contratual com conclusão pendente", () => {
    const dia = "2026-12-10";
    const venda = (id: string, endereco: string, data_final_contrato = "2026-12-02") =>
      ({ id, numero_processo: id, categoria: "venda", endereco, data_final_contrato });
    const processos = montarResumoProcessos(
      [
        venda("registro", "Apartamento em registro"),
        venda("chaves", "Entrega futura"),
        venda("pagamento", "Venda com pagamento pendente"),
        venda("hoje", "Venda com chaves hoje", dia),
        venda("futuro", "Prazo futuro", "2026-12-21"),
      ],
      [{ id: "etapa", nome: "Registro", processo_id: "registro", data_prevista: dia, responsavel: null }],
      dia,
      new Map([
        ["registro", [
          { nome: "Registro", status: "pendente", data_prevista: dia },
          { nome: "Pagamento final", status: "concluida", data_prevista: null },
        ]],
        ["chaves", [{ nome: "Entrega de Chaves", status: "pendente", data_prevista: "2026-12-22" }]],
        ["pagamento", [{ nome: "Pagamento final", status: "pendente", data_prevista: null }]],
        ["hoje", [{ nome: "Entrega de Chaves", status: "pendente", data_prevista: dia }]],
      ]),
    );

    expect(processos.prazosContrato.map(p => p.processoId)).toEqual(["pagamento", "hoje", "futuro"]);
    const html = montarHtmlResumoMatutino({ ...dados, dia, processos });
    const [etapas, vencidosEProximos] = html.split("Prazos contratuais vencidos");
    const [vencidos, proximos] = vencidosEProximos.split("Prazos contratuais de hoje e dos próximos 30 dias");
    expect(etapas).toContain("Apartamento em registro");
    expect(vencidosEProximos).not.toContain("Apartamento em registro");
    expect(vencidosEProximos).not.toContain("Entrega futura");
    expect(vencidos).toContain("Venda com pagamento pendente");
    expect(proximos).not.toContain("Venda com pagamento pendente");
    expect(proximos).toContain("Venda com chaves hoje");
    expect(proximos).toContain("Prazo futuro");
  });
  it("não marca mais o resumo como versão de teste",()=>{
    expect(montarHtmlResumoMatutino(dados)).not.toContain("Versão de teste");
  });
});
