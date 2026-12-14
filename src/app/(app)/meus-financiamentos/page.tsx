import Link from "next/link";
import { redirect } from "next/navigation";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { hojeISO } from "@/lib/data-br";
import { dataVenda, STATUS_VENDA } from "@/lib/minhas-vendas";
import {
  FILTROS_FINANCIAMENTO, comPrazoVencido, filtrarFinanciamentos, lerFiltro, montarItem,
  progressoChecklists, resumoFinanciamentos, type LinhaFinanciamento,
} from "@/lib/meus-financiamentos";
import { INPUT_CLASS } from "@/components/ui/styles";
import { ComissoesParticipante } from "./comissoes";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function MeusFinanciamentosPage({ searchParams }: { searchParams: Promise<{ filtro?: string; responsavel?: string; aba?: string; pagamento?: string }> }) {
  const [{ user, usuario }, params] = await Promise.all([getUsuarioAtual(), searchParams]);
  if (!user || !usuario?.tenant_id) redirect("/login");
  if (!usuario.ativo) redirect("/acesso-desativado");
  const supabase = await createClient();
  const perms = await getPermissoesUsuario(supabase, user.id, usuario.nivel_acesso);
  if (!perms.temFinanciamento || perms.ehCorretor || perms.ehSocialMedia) redirect("/");

  // Gestão acompanha qualquer responsável; os demais veem só os próprios financiamentos.
  const gestao = perms.podeConfigurar;
  const alvo = gestao ? (params.responsavel === "todos" ? "todos" : params.responsavel || user.id) : user.id;
  const filtro = lerFiltro(params.filtro);
  const abaComissoes = params.aba === "comissoes";

  let consulta = supabase
    .from("processos")
    .select(`id, numero_processo, status, valor_financiado, modalidade_financiamento, numero_proposta_contrato, data_assinatura, data_final_contrato, responsavel_id,
      comprador:clientes!processos_comprador_id_fkey ( nome ), bancos ( nome ), imoveis ( endereco ), usuarios!processos_responsavel_id_fkey ( nome ),
      etapas ( id, nome, status, data_prevista, data_realizada, ordem )`)
    .eq("tenant_id", usuario.tenant_id)
    .eq("categoria", "financiamento")
    .neq("status", "cancelado")
    .order("criado_em", { ascending: false })
    .limit(300);
  if (alvo !== "todos") consulta = consulta.eq("responsavel_id", alvo);

  const [{ data: processos, error }, { data: modelos }, { data: responsaveis }] = await Promise.all([
    consulta,
    supabase.from("checklists_modelo").select("checklist_grupos ( checklist_grupo_itens ( id ) )"),
    gestao
      ? supabase.from("processos").select("responsavel_id, usuarios!processos_responsavel_id_fkey ( nome )")
          .eq("tenant_id", usuario.tenant_id).eq("categoria", "financiamento").neq("status", "cancelado").not("responsavel_id", "is", null)
      : Promise.resolve({ data: [] as { responsavel_id: string | null; usuarios: { nome: string | null } | null }[] }),
  ]);
  if (error) return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">Não foi possível carregar os financiamentos. Tente novamente.</p>;

  const linhas = (processos ?? []) as unknown as LinhaFinanciamento[];
  const itensModelo = (modelos ?? []).flatMap((m) => (m.checklist_grupos ?? []).flatMap((g) => (g.checklist_grupo_itens ?? []).map((i) => i.id)));
  const { data: marcas } = linhas.length && itensModelo.length
    ? await supabase.from("processo_checklist_marcas").select("processo_id, item_id").in("processo_id", linhas.map((l) => l.id))
    : { data: [] as { processo_id: string; item_id: string }[] };
  const checklistDe = progressoChecklists(itensModelo, marcas ?? []);

  const hoje = hojeISO();
  const itens = linhas.map((l) => montarItem(l, hoje, checklistDe(l.id)));
  const visiveis = filtrarFinanciamentos(itens, filtro);
  const resumo = resumoFinanciamentos(itens);

  const opcoes = new Map<string, string>([[user.id, usuario.nome ? `${usuario.nome} (eu)` : "Eu"]]);
  for (const r of responsaveis ?? []) if (r.responsavel_id && !opcoes.has(r.responsavel_id)) opcoes.set(r.responsavel_id, r.usuarios?.nome ?? "Sem nome");
  const nomeAlvo = alvo === "todos" ? "toda a equipe" : alvo === user.id ? null : opcoes.get(alvo) ?? "responsável";
  const sufixoResponsavel = gestao && alvo !== user.id ? `&responsavel=${encodeURIComponent(alvo)}` : "";
  const link = (f: string) => `/meus-financiamentos?filtro=${f}${sufixoResponsavel}`;

  return (
    <div className="mx-auto w-full min-w-0 space-y-4">
      <CabecalhoPagina destaque
        titulo="Meus financiamentos"
        descricao={nomeAlvo ? `Financiamentos sob responsabilidade de ${nomeAlvo}: etapas, prazos e checklist.` : "Acompanhe os financiamentos em que você é o responsável: etapas, prazos e checklist."}
      />

      {gestao && (
        <form method="get" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="filtro" value={filtro} />
          {abaComissoes && <input type="hidden" name="aba" value="comissoes" />}
          <label className="text-xs font-medium text-ink-muted">Responsável
            <select name="responsavel" defaultValue={alvo} className={`mt-1 block ${INPUT_CLASS}`}>
              {[...opcoes.entries()].map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
              <option value="todos">Toda a equipe</option>
            </select>
          </label>
          <button type="submit" className="min-h-11 rounded-lg border border-border px-4 text-sm font-medium">Ver</button>
        </form>
      )}

      <nav aria-label="Seções de meus financiamentos" className="flex gap-2">
        {([[false, "Financiamentos", `/meus-financiamentos?filtro=${filtro}${sufixoResponsavel}`], [true, alvo === user.id ? "Minhas comissões" : "Comissões", `/meus-financiamentos?aba=comissoes${sufixoResponsavel}`]] as const).map(([ativa, nome, href]) => (
          <Link key={nome} href={href} aria-current={abaComissoes === ativa ? "page" : undefined}
            className={`min-h-11 rounded-lg border px-4 py-3 text-sm ${abaComissoes === ativa ? "bg-brand text-white" : "border-border"}`}>{nome}</Link>
        ))}
      </nav>

      {abaComissoes ? (
        <ComissoesParticipante tenantId={usuario.tenant_id} alvo={alvo} nomes={opcoes} pagamento={params.pagamento} sufixo={sufixoResponsavel} />
      ) : <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="v08-card v08-marca rounded-xl border border-border bg-surface p-4 shadow-sm"><p className="text-2xl font-bold">{resumo.andamento}</p><p className="text-sm">Em andamento</p></div>
        <div className="v08-card v08-rosa rounded-xl border border-border bg-surface p-4 shadow-sm"><p className={`text-2xl font-bold ${resumo.vencidos ? "text-rose-700" : ""}`}>{resumo.vencidos}</p><p className="text-sm">Com prazo vencido</p></div>
        <div className="v08-card v08-verde rounded-xl border border-border bg-surface p-4 shadow-sm"><p className="text-2xl font-bold tabular-nums">{brl(resumo.valorEmAndamento)}</p><p className="text-sm">Valor financiado em andamento</p></div>
      </div>

      <nav aria-label="Filtrar financiamentos" className="flex flex-wrap gap-2">
        {FILTROS_FINANCIAMENTO.map(([valor, nome]) => (
          <Link key={valor} href={link(valor)} aria-current={filtro === valor ? "page" : undefined}
            className={`min-h-11 rounded-lg border px-3 py-3 text-sm ${filtro === valor ? "bg-brand text-white" : "border-border"}`}>{nome}</Link>
        ))}
      </nav>

      {!visiveis.length ? (
        <p className="rounded-xl border border-border p-6 text-ink-muted">
          Nenhum financiamento neste filtro. Os financiamentos aparecem aqui quando você é o responsável no processo.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visiveis.map((f) => {
            const vencido = comPrazoVencido(f);
            return (
              <Link key={f.id} href={`/processos/${f.id}`} className={`v08-card min-w-0 rounded-xl border bg-surface p-4 hover:border-brand ${vencido ? "v08-rosa border-rose-200" : "v08-marca border-border"}`}>
                <p className="text-xs text-ink-muted">{f.numero} · {STATUS_VENDA[f.status]?.replace("Concluída", "Concluído") ?? f.status}</p>
                <h2 className="mt-2 break-words font-semibold">{f.cliente}</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {f.banco}{f.modalidade ? ` · ${f.modalidade}` : ""}{f.valorFinanciado !== null ? ` · ${brl(f.valorFinanciado)}` : ""}
                </p>
                {f.imovel && <p className="mt-1 break-words text-xs text-ink-muted">{f.imovel}</p>}
                <p className="mt-3 text-sm">Etapa atual: {f.resumo.atual?.nome || (f.etapas.length ? "Etapas concluídas" : "Etapas ainda não definidas")}</p>
                <p className="mt-1 text-sm">Próximo prazo: {dataVenda(f.resumo.proximo?.prevista ?? null)}{f.resumo.proximo && ` · ${f.resumo.proximo.nome}`}</p>
                {f.resumo.total > 0 && <p className="mt-1 text-sm">Etapas: {f.resumo.concluidas} de {f.resumo.total} concluídas</p>}
                {f.checklist && <p className="mt-1 text-sm">Checklist: {f.checklist.feitos} de {f.checklist.total} itens</p>}
                {f.resumo.etapaVencida && <p className="mt-2 text-sm font-semibold text-rose-700">Há etapa com prazo vencido</p>}
                {f.resumo.contratoVencido && <p className="mt-2 text-sm font-semibold text-rose-700">Prazo do contrato vencido</p>}
                {alvo === "todos" && <p className="mt-3 text-xs text-ink-muted">Responsável: {f.responsavel ?? "não definido"}</p>}
              </Link>
            );
          })}
        </div>
      )}
      </>}
    </div>
  );
}
