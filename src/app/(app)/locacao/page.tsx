import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { carregarVisaoLocacao, VisaoLocacao } from "./visao-locacao";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { comPrazo } from "@/lib/com-prazo";
import { ListaContratosLocacao } from "@/components/lista-contratos-locacao";
import { TIPO_CONTA_LABEL } from "@/lib/types";
import { calcularUrgencia, URGENCIA_COR } from "@/lib/alertas";
import { CabecalhoSecao } from "@/components/cabecalho-secao";
import { House, Plus } from "lucide-react";
import { NavegacaoContexto } from "@/components/navegacao-contexto";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { montarMenu } from "@/lib/menu";
import { AcessosLocacaoV08, AgendaContratualV08, carregarRescisoesV08, QuadroRescisoes } from "./fluxos-v08";
import { CalculadoraMultaRescisoria } from "@/components/calculadora-multa-rescisoria";
import { hojeISO } from "@/lib/data-br";
import { addMonths, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
type Aba = "resumo" | "contratos" | "inadimplencias" | "multa" | "entrada" | "agenda" | "rescisao" | "recursos";
type Filtro = "mes" | "atrasadas" | "pagas" | undefined;

export default async function LocacaoPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; aba?: string; filtro?: string }>;
}) {
  const { mes, aba: abaParam, filtro: filtroParam } = await searchParams;
  const aba: Aba =
    abaParam === "contratos"
      ? "contratos"
      : abaParam === "inadimplencias"
        ? "inadimplencias"
        : abaParam === "multa"
          ? "multa"
          : abaParam === "entrada" || abaParam === "agenda" || abaParam === "rescisao" || abaParam === "recursos" ? abaParam : "resumo";
  const filtro: Filtro =
    filtroParam === "mes" || filtroParam === "atrasadas" || filtroParam === "pagas"
      ? filtroParam
      : undefined;

  const supabase = await createClient();
  const hojeTarefas = hojeISO();
  const sessao = await getUsuarioAtual();
  const permissoes = sessao.user && sessao.usuario ? await getPermissoesUsuario(supabase, sessao.user.id, sessao.usuario.nivel_acesso) : null;
  const menuLocacao = permissoes ? montarMenu(permissoes).find(i => i.label === "Locação") : null;
  const temDebitos = !!menuLocacao && "children" in menuLocacao && menuLocacao.children.some(i => "href" in i && i.href === "/locacao/debitos");
  const linksLocacao = [
    { href: "/locacao?aba=resumo", label: "Visão geral" },
    { href: "/locacao?aba=contratos", label: "Carteira de locação" },
    { href: "/locacao?aba=entrada", label: "Novas locações" },
    { href: "/locacao/anuncios", label: "Anúncios de locação" },
    { href: "/locacao?aba=agenda", label: "Reajustes e renovações" },
    ...(temDebitos ? [{ href: "/locacao/debitos", label: "Débitos e encargos" }] : []),
    { href: "/locacao?aba=rescisao", label: "Rescisões e desocupações" },
    { href: "/locacao/caucoes", label: "Garantias e cauções" },
    { href: "/locacao?aba=recursos", label: "Documentos e ferramentas" },
  ];

  const mesReferencia = mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? parseISO(`${mes}-01`) : new Date(`${hojeISO()}T00:00:00`);
  const inicioMes = format(mesReferencia, "yyyy-MM-01");
  const fimMes = format(addMonths(mesReferencia, 1), "yyyy-MM-01");
  const mesLabel = format(mesReferencia, "MMMM yyyy", { locale: ptBR });

  // As fontes independentes carregam em paralelo.
  const [
    { data: contratos },
    { data: contasPendentesRaw },
    { data: contasPagasNoMesRaw },
    visao,
    rescisoes,
  ] = await Promise.all([
    supabase
      .from("contratos_locacao")
      .select(
        `id, numero, ativo, criado_em, vigencia_fim,
         imoveis ( endereco ),
         locador:clientes!contratos_locacao_locador_id_fkey ( nome ),
         locatario:clientes!contratos_locacao_locatario_id_fkey ( nome )`
      )
      .order("criado_em", { ascending: false }),
    supabase
      .from("contas_locacao")
      .select("id, tipo, status, competencia, contrato_id, vencimento")
      .eq("status", "pendente")
      .order("vencimento", { ascending: true, nullsFirst: true }),
    supabase
      .from("contas_locacao")
      .select("id, tipo, status, competencia, contrato_id, vencimento")
      .eq("status", "pago")
      .gte("competencia", inicioMes)
      .lt("competencia", fimMes)
      .order("competencia", { ascending: false }),
    (aba === "resumo" || aba === "agenda") && sessao.user && sessao.usuario?.tenant_id ? comPrazo(carregarVisaoLocacao(supabase, sessao.usuario.tenant_id, sessao.user.id, sessao.usuario.nivel_acesso, hojeTarefas), 8000, null) : null,
    (aba === "resumo" || aba === "rescisao") && permissoes?.temLocacao && sessao.usuario?.tenant_id ? comPrazo(carregarRescisoesV08(supabase, sessao.usuario.tenant_id), 8000, null) : null,
  ]);

  type ContaLinha = {
    id: string;
    tipo: import("@/lib/types").TipoContaLocacao;
    status: string;
    competencia: string;
    contrato_id: string;
    vencimento: string | null;
  };
  const contasPendentes = (contasPendentesRaw ?? []) as ContaLinha[];
  const contasPagasNoMes = (contasPagasNoMesRaw ?? []) as ContaLinha[];

  const pendentesNoMes = contasPendentes.filter(
    (c) => c.competencia >= inicioMes && c.competencia < fimMes
  );
  const atrasadasLista = contasPendentes.filter(
    (c) =>
      calcularUrgencia({ status: "pendente", data_prevista: c.vencimento ?? c.competencia }).urgencia ===
      "atrasada"
  );

  type ContratoRow = {
    id: string;
    numero: string;
    ativo: boolean;
    vigencia_fim: string | null;
    imoveis: { endereco: string } | null;
    locador: { nome: string } | null;
    locatario: { nome: string } | null;
  };
  const listaContratos = (contratos ?? []) as unknown as ContratoRow[];

  const contratosPorId = new Map(listaContratos.map((c) => [c.id, c]));

  const vencidasPorContrato = new Map<string, number>();
  contasPendentes.forEach((c) => {
    const { urgencia } = calcularUrgencia({
      status: "pendente",
      data_prevista: c.vencimento ?? c.competencia,
    });
    if (urgencia === "atrasada") {
      vencidasPorContrato.set(c.contrato_id, (vencidasPorContrato.get(c.contrato_id) ?? 0) + 1);
    }
  });
  const totalContratosAtivos = listaContratos.filter((c) => c.ativo).length;
  const vencidos = listaContratos.flatMap(c => c.ativo && c.vigencia_fim && c.vigencia_fim < hojeTarefas
    ? [{ id:c.id, titulo:c.imoveis?.endereco || c.numero, data:c.vigencia_fim }] : []).sort((a,b)=>a.data.localeCompare(b.data));
  const titulos: Record<Aba,string> = { resumo:"Locação", contratos:"Carteira de locação", entrada:"Novas locações", agenda:"Reajustes e renovações", rescisao:"Rescisões e desocupações", recursos:"Documentos e ferramentas", inadimplencias:"Contas da locação", multa:"Multa rescisória" };

  // qual lista mostrar embaixo, conforme o cartão clicado
  const listaExibida =
    filtro === "mes" ? pendentesNoMes : filtro === "atrasadas" ? atrasadasLista : filtro === "pagas" ? contasPagasNoMes : contasPendentes;
  const tituloLista =
    filtro === "mes"
      ? `Contas pendentes em ${mesLabel}`
      : filtro === "atrasadas"
        ? "Contas atrasadas"
        : filtro === "pagas"
          ? `Contas pagas em ${mesLabel}`
          : "Contas pendentes";

  return (
    <div className="w-full min-w-0 space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border border-t-[3px] border-t-brand bg-surface px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><House size={22} aria-hidden="true" /></div>
          <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-ink">{titulos[aba]}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {aba === "resumo" ? "Acompanhe sua carteira, prazos e processos em um só lugar." : `${totalContratosAtivos} contratos ativos · ${contasPendentes.length} contas pendentes`}
          </p>
          </div>
        </div>
        {(aba === "contratos" || aba === "resumo") && (
          <Link
            href="/locacao/novo"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            <Plus size={17} aria-hidden="true" /> Novo contrato
          </Link>
        )}
      </div>

      {permissoes?.temLocacao && !permissoes.ehCorretor && !permissoes.ehSocialMedia && <NavegacaoContexto links={linksLocacao} nome="Módulos da locação" hrefAtivo={"/locacao?aba="+aba} />}
      {aba === "contratos" ? (
        <div className="space-y-6">
          <CabecalhoSecao icon={House} titulo="Contratos ativos" descricao="Imóvel, partes do contrato e contas vencidas em um só lugar." />
          <ListaContratosLocacao contratos={listaContratos.filter(c => c.ativo)} vencidas={Object.fromEntries(vencidasPorContrato)} />
          {listaContratos.some(c => !c.ativo) && <details className="rounded-xl border border-border/60 bg-surface shadow-sm">
            <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-ink-muted hover:text-ink">Contratos encerrados ({listaContratos.filter(c => !c.ativo).length})</summary>
            <div className="border-t border-border p-3 sm:p-5"><ListaContratosLocacao contratos={listaContratos.filter(c => !c.ativo)} vencidas={Object.fromEntries(vencidasPorContrato)} encerrados /></div>
          </details>}
        </div>
      ) : aba === "resumo" ? (
        <VisaoLocacao visao={visao?.valor ?? null} ativos={totalContratosAtivos} gestor={["diretor", "gerente"].includes(sessao.usuario?.nivel_acesso ?? "")} rescisoes={rescisoes?.valor?.length ?? null} vencidos={vencidos} />
      ) : aba === "rescisao" ? (
        <QuadroRescisoes rescisoes={rescisoes?.valor ?? null} contratos={listaContratos} />
      ) : aba === "agenda" ? (
        <AgendaContratualV08 carteira={visao?.valor?.carteira ?? null} vencidos={vencidos} />
      ) : aba === "entrada" || aba === "recursos" ? (
        <AcessosLocacaoV08 tipo={aba} permissoes={permissoes} />
      ) : aba === "inadimplencias" ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-border/60 bg-surface shadow-sm p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">{tituloLista}</p>
              {filtro && (
                <Link
                  href={`/locacao?aba=inadimplencias&mes=${format(mesReferencia, "yyyy-MM")}`}
                  className="text-xs text-ink-muted hover:underline"
                >
                  limpar filtro
                </Link>
              )}
            </div>
            {listaExibida.length === 0 ? (
              <p className="text-sm text-ink-muted">Nada aqui. 🎉</p>
            ) : (
              <ul className="space-y-1.5">
                {listaExibida.slice(0, 30).map((c) => {
                  const contrato = contratosPorId.get(c.contrato_id);
                  const pago = c.status === "pago";
                  const { urgencia } = calcularUrgencia({
                    status: pago ? "concluida" : "pendente",
                    data_prevista: c.vencimento ?? c.competencia,
                  });
                  const barra = pago
                    ? "border-l-emerald-500"
                    : urgencia === "atrasada"
                      ? "border-l-rose-500"
                      : "border-l-amber-500";
                  return (
                    <li
                      key={c.id}
                      className={`flex items-center justify-between gap-3 rounded-lg border border-l-[3px] border-border bg-background/40 px-3 py-2.5 text-sm ${barra}`}
                    >
                      <Link href={`/locacao/${c.contrato_id}`} className="hover:underline">
                        <span className="font-medium text-ink">
                          {contrato?.imoveis?.endereco ?? contrato?.numero ?? "—"}
                        </span>
                        <span className="text-ink-muted"> — {TIPO_CONTA_LABEL[c.tipo]}</span>
                      </Link>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                          pago ? URGENCIA_COR.concluida : URGENCIA_COR[urgencia]
                        }`}
                      >
                        {new Date(c.competencia + "T00:00:00").toLocaleDateString("pt-BR", {
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : aba === "multa" ? (
        <CalculadoraMultaRescisoria />
      ) : null}
      <details className="group rounded-xl border border-border/60 bg-surface">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-semibold text-ink">
          Ferramentas da locação
          <span className="ml-auto text-xs font-normal text-ink-muted">E-mails e cálculos</span>
        </summary>
        <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border px-4 py-3">
          <Link href="/locacao/emails" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline">E-mails da Locação</Link>
          <Link href="/locacao/multa-juros" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline">Multa e juros por atraso</Link>
          <Link href="/locacao?aba=multa" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline">Cálculo de multa rescisória</Link>
        </div>
      </details>

    </div>
  );
}
