import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, ChevronDown, Download, ShieldCheck, AlertTriangle, CircleDollarSign, Clock } from "lucide-react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { NavegacaoContexto } from "@/components/navegacao-contexto";
import { CARD_CLASS, INPUT_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { carregarCarteiraGarantias, type LinhaCaucao } from "@/lib/locacao/caucoes-relatorio";
import { GARANTIAS_LOCACAO, garantiaDaLista, resumoCaucoes, resumirGarantias } from "@/lib/locacao/garantias";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";

export const metadata = { title: "Garantias e cauções | Vitral" };
const moeda = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (iso: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—");
const normalizar = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function ListaGarantias({ itens, caucao = false }: { itens: LinhaCaucao[]; caucao?: boolean }) {
  if (!itens.length) return <p className="px-4 py-8 text-center text-sm text-ink-muted">Nenhum contrato neste recorte.</p>;
  return <ul className="divide-y divide-border">
    {itens.map(c => {
      const tipo = garantiaDaLista(c.garantia_locaticia);
      const faltaValor = tipo === "Caução" && !(c.caucao_valor_centavos && c.caucao_valor_centavos > 0);
      return <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Link href={caucao ? `/locacao/caucoes/${c.id}` : `/locacao/${c.id}#dados-contrato`} className="flex min-h-11 min-w-0 flex-1 basis-64 items-center gap-3 text-ink hover:text-brand">
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-semibold">{c.endereco || `Contrato ${c.numero ?? ""}`}</span>
            <span className="mt-1 block break-words text-xs text-ink-muted">
              {[c.locatario && `Locatário: ${c.locatario}`, c.numero && `Contrato ${c.numero}`, !c.ativo ? `Encerrado ${dataBR(c.data_encerramento ?? c.vigencia_fim)}` : c.vigencia_inicio ? `Desde ${dataBR(c.vigencia_inicio)}` : null].filter(Boolean).join(" · ")}
            </span>
            {c.locador && <span className="block break-words text-xs text-ink-muted">Locador: {c.locador}</span>}
          </span>
          <ChevronRight size={16} className="shrink-0 text-brand" aria-hidden="true" />
        </Link>
        <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
          {!caucao && <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (!tipo || tipo === "Sem garantia" ? "bg-amber-50 text-amber-800" : tipo === "Caução" ? "bg-emerald-50 text-emerald-800" : "bg-sky-50 text-sky-800")}>{tipo ?? "Revisar cadastro"}</span>}
          {tipo === "Caução" && <p className={"text-sm font-semibold tabular-nums " + (faltaValor ? "text-amber-800" : "text-ink")}>{faltaValor ? "Valor não informado" : moeda(c.caucao_valor_centavos!)}</p>}
          {caucao ? <Link href={`/locacao/${c.id}#dados-contrato`} className="inline-flex min-h-11 items-center text-xs font-semibold text-brand hover:underline">Ver contrato</Link> :
            tipo === "Caução" && <Link href={`/locacao/caucoes/${c.id}`} className="inline-flex min-h-11 items-center text-xs font-semibold text-brand hover:underline">Movimentações</Link>}
        </div>
      </li>;
    })}
  </ul>;
}

export default async function CaucoesPage({ searchParams }: { searchParams: Promise<{ aba?: string; q?: string; tipo?: string }> }) {
  const sp = await searchParams;
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.tenant_id || !usuario.ativo) redirect("/login");
  const supabase = await createClient();
  const perms = await getPermissoesUsuario(supabase, user.id, usuario.nivel_acesso);
  if (!perms.temLocacao || perms.ehCorretor || perms.ehSocialMedia) redirect("/");

  const [carteira, { count: pendentes, error: erroPendentes }] = await Promise.all([
    carregarCarteiraGarantias(supabase, usuario.tenant_id),
    supabase.from("caucao_movimentacoes").select("id", { count: "exact", head: true })
      .eq("tenant_id", usuario.tenant_id).eq("situacao", "pendente_conferencia"),
  ]);
  const resumo = resumirGarantias(carteira.linhas);
  const caucao = resumoCaucoes(carteira.linhas);
  const aba = sp.aba === "caucoes" ? "caucoes" : "garantias";
  const q = (sp.q ?? "").trim().slice(0, 100);
  const tipo = sp.tipo === "sem_cadastro" ? "sem_cadastro" : garantiaDaLista(sp.tipo) ?? "";
  const busca = (itens: LinhaCaucao[]) => {
    const termos = normalizar(q).split(/\s+/).filter(Boolean);
    return itens.filter(c => termos.every(t => normalizar([c.numero, c.endereco, c.locatario, c.locador].filter(Boolean).join(" ")).includes(t)));
  };
  const garantiasFiltradas = busca(resumo.ativos.filter(c => !tipo || (tipo === "sem_cadastro" ? garantiaDaLista(c.garantia_locaticia) === null : garantiaDaLista(c.garantia_locaticia) === tipo)));
  const links = [{ href: "/locacao/caucoes", label: "Garantias da carteira" }, { href: "/locacao/caucoes?aba=caucoes", label: "Cauções" }];
  const indicadores = [
    { label: "Contratos ativos", valor: carteira.indisponivel ? "—" : String(resumo.ativos.length), detalhe: "Todas as garantias", Icone: ShieldCheck, cor: "border-t-sky-600 text-sky-700" },
    { label: "Garantias a revisar", valor: carteira.indisponivel ? "—" : String(resumo.semCadastro.length + resumo.semGarantia.length), detalhe: carteira.indisponivel ? "Dados indisponíveis" : `${resumo.semCadastro.length} sem cadastro · ${resumo.semGarantia.length} sem garantia`, Icone: AlertTriangle, cor: "border-t-amber-600 text-amber-700" },
    { label: "Cauções previstas", valor: carteira.indisponivel ? "—" : moeda(caucao.totalCentavos), detalhe: carteira.indisponivel ? "Dados indisponíveis" : `${caucao.ativos.length} ativos · ${caucao.semValor.length} sem valor`, Icone: CircleDollarSign, cor: "border-t-emerald-600 text-emerald-700" },
    { label: "Movimentos a conferir", valor: erroPendentes || pendentes === null ? "—" : String(pendentes), detalhe: "Conciliação bancária pendente", Icone: Clock, cor: "border-t-brand text-brand" },
  ];
  return <div className="w-full min-w-0 space-y-4">
    <CabecalhoPagina destaque titulo="Garantias e cauções" descricao="Acompanhe a proteção contratual e as cauções da carteira de locação." acao={!carteira.indisponivel && <a href="/locacao/caucoes/csv" download className={SECONDARY_BUTTON_CLASS}><Download size={15}/> Planilha de cauções</a>} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {indicadores.map(({label,valor,detalhe,Icone,cor}) => <div key={label} className={CARD_CLASS + " min-w-0 border-t-[3px] p-4 " + cor}>
        <p className="flex items-center gap-2 text-xs font-semibold"><Icone size={17}/>{label}</p>
        <p className="mt-2 break-words text-xl font-bold tabular-nums text-ink">{valor}</p>
        <p className="mt-1 text-xs text-ink-muted">{detalhe}</p>
      </div>)}
    </div>
    <NavegacaoContexto links={links} nome="Garantias e cauções" hrefAtivo={aba === "caucoes" ? links[1].href : links[0].href} />
    {carteira.indisponivel ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Não foi possível carregar os contratos. Atualize antes de conferir saldos ou exportar a planilha.</p> : <>
      {aba === "garantias" && <section className={CARD_CLASS + " overflow-hidden"}>
        <div className="border-b border-border p-4">
          <h2 className="text-sm font-bold text-ink">Contratos ativos por garantia</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {resumo.grupos.filter(g => g.contratos.length > 0).map(g => <span key={g.garantia} className="inline-flex items-center gap-2 rounded-md bg-background px-2.5 py-1.5 text-xs text-ink-muted">{g.garantia} <strong className="text-ink">{g.contratos.length}</strong></span>)}
            {resumo.semCadastro.length > 0 && <span className="inline-flex items-center gap-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800">Revisar cadastro {resumo.semCadastro.length}</span>}
          </div>
        </div>
        <form method="get" className="grid gap-2 border-b border-border p-4 sm:grid-cols-[minmax(0,1fr)_minmax(180px,270px)_auto]">
          <input name="q" defaultValue={q} placeholder="Buscar imóvel, contrato, locatário ou locador" className={INPUT_CLASS} aria-label="Buscar contrato" />
          <select name="tipo" defaultValue={tipo} className={INPUT_CLASS} aria-label="Filtrar garantia"><option value="">Todas as garantias</option>{GARANTIAS_LOCACAO.map(g => <option key={g}>{g}</option>)}<option value="sem_cadastro">Revisar cadastro</option></select>
          <button type="submit" className={SECONDARY_BUTTON_CLASS}>Filtrar</button>
        </form>
        <div className="flex items-center justify-between gap-2 px-4 py-2 text-xs text-ink-muted"><span>{garantiasFiltradas.length} de {resumo.ativos.length} contratos ativos</span>{(q || tipo) && <Link href="/locacao/caucoes" className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline">Limpar filtros</Link>}</div>
        <ListaGarantias itens={garantiasFiltradas} />
      </section>}
      {aba === "caucoes" && <>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 text-sm text-amber-900"><strong>Saldo bancário confirmado: não apurado.</strong> O total previsto é contratual e não comprova depósitos. Abra as movimentações para registrar valores documentados sem criar lançamentos bancários.</div>
        <section className={CARD_CLASS + " overflow-hidden border-t-[3px] border-t-emerald-600"}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3"><h2 className="text-sm font-bold text-ink">Cauções de contratos ativos</h2><span className="text-xs text-ink-muted">{caucao.ativos.length} contratos · {moeda(caucao.totalCentavos)} previstos</span></div>
          <form method="get" className="flex flex-wrap gap-2 border-b border-border p-4"><input type="hidden" name="aba" value="caucoes"/><input name="q" defaultValue={q} placeholder="Buscar imóvel, contrato ou parte" className={INPUT_CLASS+" !w-auto min-w-0 flex-1 basis-56"} aria-label="Buscar caução"/><button type="submit" className={SECONDARY_BUTTON_CLASS}>Buscar</button>{q && <Link href="/locacao/caucoes?aba=caucoes" className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand">Limpar</Link>}</form>
          <ListaGarantias itens={busca(caucao.ativos)} caucao />
        </section>
        {caucao.encerrados.length > 0 && <details className={CARD_CLASS + " group"}>
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-bold text-ink">Cauções de contratos encerrados ({caucao.encerrados.length}) <ChevronDown size={16} className="text-ink-muted transition group-open:rotate-180"/></summary>
          <p className="border-t border-border px-4 py-3 text-xs text-ink-muted">Fora do total ativo. Confira depósito, rendimentos e devolução.</p>
          <ListaGarantias itens={busca(caucao.encerrados)} caucao />
        </details>}
      </>}
    </>}
  </div>;
}
