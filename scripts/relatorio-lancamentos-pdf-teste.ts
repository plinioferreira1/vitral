// Layout do PDF de lançamentos sem banco: npx tsx scripts/relatorio-lancamentos-pdf-teste.ts <pasta>  (dados fictícios)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gerarPdfRelatorioLancamentos, montarRelatorio } from "../src/lib/financeiro/relatorio-lancamentos";

const pasta = process.argv[2] ?? ".";
const ler = (p: string) => new Uint8Array(readFileSync(join(process.cwd(), p)));
const sans = ler("public/fonts/avaliacao/LiberationSans-Regular.ttf");
const negrito = ler("public/fonts/avaliacao/LiberationSans-Bold.ttf");
const base = { competencia: null, recorrencia_id: null };
const fornecedores = ["Escritório Exemplo de Advocacia", "Contabilidade Exemplo", "Energia Exemplo", "Portal Imobiliário Exemplo", null];
const categorias = ["Honorários Advocatícios", "Honorários Contábeis", "Energia Elétrica", "Sites e Portais Imobiliários", "Serviços de Limpeza / Diarista"];
const lancs = Array.from({ length: 34 }, (_, i) => ({
  ...base, id: `l${i}`, descricao: i % 7 === 0 ? `Seguro incêndio – apólice 0000${i} – parcela ${(i % 4) + 1}/4 (fictício)` : `Despesa de exemplo ${i + 1}`,
  valor: 120 + i * 37.15, vencimento: `2026-12-${String((i % 28) + 1).padStart(2, "0")}`,
  status: i % 5 === 0 ? "pago" : i % 11 === 0 ? "pago_parcial" : i % 13 === 0 ? "cancelado" : "pendente",
  recorrencia_id: i % 3 === 0 ? "r" : null,
  financeiro_pessoas: fornecedores[i % 5] ? { nome: fornecedores[i % 5]! } : null,
  financeiro_categorias: { nome: categorias[i % 5] },
}));
const baixas = lancs.filter((l) => l.status === "pago").map((l) => ({ lancamento_id: l.id, valor: l.valor }))
  .concat(lancs.filter((l) => l.status === "pago_parcial").map((l) => ({ lancamento_id: l.id, valor: 50 })));
const r = montarRelatorio(lancs, baixas, { tipo: "despesa", hoje: "2026-12-15", titulo: "Contas a pagar", periodo: "Vencimento em dezembro/2026", filtros: ["Empresa: Sacra Netimóveis"], geradoEm: "15/12/2026 10:00", geradoPor: "Equipe (fictício)" });
gerarPdfRelatorioLancamentos(r, { timbrado: { bytes: ler("public/brand/papel-timbrado-sacra.jpg"), mime: "image/jpeg" }, fontes: { serif: sans, serifItalico: sans, sans, sansNegrito: negrito } })
  .then((bytes) => { writeFileSync(join(pasta, "contas-a-pagar.pdf"), bytes); console.log("ok", bytes.length); });
