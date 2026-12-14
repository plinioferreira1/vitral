import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, BookOpen, CheckCircle2, Circle, GraduationCap, PlayCircle, Settings2 } from "lucide-react";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { CentralAjuda } from "@/components/central-ajuda";
import { GUIAS_FIXOS } from "@/lib/ajuda/guias";
import { assuntoDe, semDuplicados, tutorialParaTopico } from "@/lib/ajuda/topicos";
import { montarTrilha } from "@/lib/ajuda/trilhas";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { BotaoEnviar } from "@/components/botao-enviar";
import { marcarEtapaAprendizagem } from "../aprendizagem/actions";

export default async function OnboardingAjudaPage({ searchParams }: { searchParams: Promise<{ assunto?: string; q?: string }> }) {
  const { assunto: assuntoParam, q } = await searchParams;
  const buscaInicial = String(q ?? "").slice(0, 120);
  const assuntoEscolhido = assuntoParam ? assuntoDe(assuntoParam) : null;
  const assuntoInicial = assuntoEscolhido && assuntoEscolhido !== "Outros" ? assuntoEscolhido : null;
  const { user, usuario } = await getUsuarioAtual();
  if (!user || !usuario?.ativo || !usuario.tenant_id) redirect("/login");
  const db = await createClient();
  const [{ data: etapas, error: erroEtapas }, { data: progresso }, { data: tutoriais, error: erroTutoriais }, permissoes] = await Promise.all([
    db.from("onboarding_etapas").select("id,nome,descricao,link,ordem")
      .eq("tenant_id", usuario.tenant_id).order("ordem"),
    db.from("onboarding_status").select("etapa_id,concluida").eq("usuario_id", user.id),
    db.from("tutoriais").select("id,categoria,tipo,titulo,descricao,conteudo,link,ordem")
      .eq("tenant_id", usuario.tenant_id).order("categoria").order("ordem"),
    getPermissoesUsuario(db, user.id, usuario.nivel_acesso),
  ]);
  if (erroEtapas || erroTutoriais) {
    return <p role="alert" className="rounded-xl border border-rose-200 p-5 text-sm text-rose-700">
      Não foi possível carregar o Onboarding e Ajuda. Tente novamente.
    </p>;
  }
  const concluidas = new Set((progresso ?? []).filter(p => p.concluida).map(p => p.etapa_id));
  const total = etapas?.length ?? 0;
  const feitos = (etapas ?? []).filter(e => concluidas.has(e.id)).length;
  const trilha = montarTrilha(usuario.nivel_acesso, permissoes);
  const proxima = (etapas ?? []).find(e => !concluidas.has(e.id));
  const onboardingCompleto = total > 0 && feitos === total;
  const gestor = ["diretor","gerente"].includes(usuario.nivel_acesso);
  // Guias fixos primeiro: em título repetido, fica o guia (o link #slug dele já foi enviado à equipe).
  const topicos = semDuplicados([...GUIAS_FIXOS, ...(tutoriais ?? []).map(tutorialParaTopico)]);

  const etapasLista = <div className="mt-4 space-y-2">
    {!total ? <p className="rounded-lg border border-dashed border-border p-4 text-sm text-ink-muted">O checklist ainda não foi configurado pela gestão.</p> :
      (etapas ?? []).map(e => {
        const feita = concluidas.has(e.id);
        const ehProxima = proxima?.id === e.id;
        return <article key={e.id} className={"flex flex-wrap items-center gap-3 rounded-xl border p-3 " + (ehProxima ? "border-brand/50 bg-brand-soft/40" : "border-border/70")}>
          <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-full " + (feita ? "bg-emerald-50 text-emerald-700" : "bg-background text-ink-muted")}>
            {feita ? <CheckCircle2 size={18} aria-hidden/> : <Circle size={18} aria-hidden/>}
            <span className="sr-only">{feita ? "Concluída" : "Pendente"}</span>
          </span>
          <div className="min-w-0 flex-1">
            {ehProxima && <p className="text-xs font-semibold uppercase tracking-wide text-brand">Próximo passo</p>}
            <p className={"text-sm font-semibold " + (feita ? "text-ink-muted line-through decoration-ink-muted/40" : "text-ink")}>{e.nome}</p>
            {e.descricao && <p className="text-xs text-ink-muted">{e.descricao}</p>}
            {e.link && <Link href={e.link} className="mt-1 inline-flex min-h-8 items-center gap-1 text-xs font-medium text-brand hover:underline">Abrir etapa <ArrowUpRight size={13} aria-hidden/></Link>}
          </div>
          <form action={marcarEtapaAprendizagem}>
            <input type="hidden" name="etapa_id" value={e.id}/>
            <input type="hidden" name="concluir" value={feita ? "0" : "1"}/>
            <BotaoEnviar textoEnviando="Salvando…" aria-label={`${feita ? "Desmarcar" : "Concluir"} etapa: ${e.nome}`}
              className={"min-h-11 rounded-lg px-3 py-2 text-xs font-semibold " + (feita ? "border border-border text-ink-muted" : "bg-brand text-white")}>
              {feita ? "Desmarcar" : "Concluir"}
            </BotaoEnviar>
          </form>
        </article>;
      })}
  </div>;

  const cartaoTrilha = <div className="v08-card v08-ouro min-w-0 rounded-xl border border-border bg-surface shadow-sm">
    <div className="v08-form-heading flex items-center gap-2 rounded-t-lg px-4 py-3"><BookOpen size={19} aria-hidden/><h3 className="text-sm font-semibold">Sua trilha · {trilha.nome}</h3></div>
    <div className="p-4 sm:p-5">
    <p className="mt-2 text-sm text-ink-muted">Atalhos para as telas que você usa no dia a dia.</p>
    <div className="mt-4 space-y-3">{trilha.links.map(l =>
      <Link key={l.href} href={l.href} className="flex items-start gap-2 rounded-lg border border-border/70 p-3 hover:bg-background">
        <ArrowUpRight size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden/>
        <span><strong className="block text-sm text-ink">{l.titulo}</strong><span className="block text-xs text-ink-muted">{l.descricao}</span></span>
      </Link>)}
    </div>
    </div>
  </div>;

  return <div className="mx-auto w-full min-w-0 space-y-4">
    <CabecalhoPagina destaque titulo="Onboarding e Ajuda"
      descricao="Aprenda a usar o VITRAL, acompanhe seus primeiros passos e consulte tutoriais, guias e documentos em um único lugar. Nas telas, o link “Como usar” traz direto o guia daquele assunto." />
    <nav aria-label="Seções de Onboarding e Ajuda" className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">
      <a href="#biblioteca" className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium text-brand hover:bg-background">Tutoriais e guias</a>
      <a href="#onboarding" className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium text-brand hover:bg-background">Meu onboarding {total > 0 && <span className="ml-1 tabular-nums text-ink-muted">({feitos}/{total})</span>}</a>
      {gestor && <a href="#gestao" className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium text-brand hover:bg-background">Gestão do conteúdo</a>}
    </nav>

    {!onboardingCompleto && <section id="onboarding" className="scroll-mt-24 space-y-4" aria-labelledby="titulo-onboarding">
      <div className="flex items-center gap-2"><GraduationCap size={20} className="text-brand" aria-hidden/><h2 id="titulo-onboarding" className="text-lg font-semibold text-ink">Meu onboarding</h2></div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="v08-card v08-marca min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div><h3 className="font-semibold text-ink">Primeiros passos</h3><p className="mt-1 text-sm text-ink-muted">{proxima ? <>Siga a ordem e marque cada etapa ao concluir. Agora: <strong className="text-ink">{proxima.nome}</strong>.</> : "Marque uma etapa quando concluir a atividade."}</p></div>
            <span className="text-xl font-semibold text-brand tabular-nums" aria-label={`${feitos} de ${total} etapas concluídas`}>{feitos}/{total}</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-background" role="progressbar" aria-label="Progresso do onboarding" aria-valuemin={0} aria-valuemax={total} aria-valuenow={feitos}>
            <div className="h-full rounded-full bg-brand" style={{width: (total ? feitos / total * 100 : 0) + "%"}} />
          </div>
          {etapasLista}
        </div>
        {cartaoTrilha}
      </div>
    </section>}

    <section id="biblioteca" className="scroll-mt-24 space-y-4" aria-labelledby="titulo-biblioteca">
      <div className="flex items-center gap-2"><PlayCircle size={20} className="text-brand" aria-hidden/><h2 id="titulo-biblioteca" className="text-lg font-semibold text-ink">Tutoriais, guias e materiais</h2></div>
      <p className="text-sm text-ink-muted">Busque vídeos, passo a passo, modelos de mensagem, documentos e links úteis, organizados por assunto.</p>
      <CentralAjuda topicos={topicos} assuntoInicial={assuntoInicial} buscaInicial={buscaInicial}/>
    </section>

    {onboardingCompleto && <section id="onboarding" className="scroll-mt-24 space-y-4" aria-labelledby="titulo-onboarding">
      <details className="v08-card v08-verde group rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 marker:hidden">
          <CheckCircle2 size={20} className="shrink-0 text-emerald-700" aria-hidden/>
          <span className="min-w-0 flex-1">
            <span id="titulo-onboarding" className="block font-semibold text-ink">Onboarding concluído ({feitos}/{total})</span>
            <span className="block text-sm text-ink-muted">Todas as etapas foram marcadas. Toque para rever.</span>
          </span>
        </summary>
        {etapasLista}
      </details>
      {cartaoTrilha}
    </section>}

    {gestor && <section id="gestao" className="v08-card v08-azul scroll-mt-24 rounded-xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-center gap-2"><Settings2 size={20} className="text-brand" aria-hidden/><h2 className="text-lg font-semibold text-ink">Gestão do onboarding e conteúdo</h2></div>
      <p className="mt-2 text-sm text-ink-muted">Edite tutoriais e etapas de integração. Tutoriais com o mesmo título de outro conteúdo ficam ocultos na Central — a tela de tutoriais aponta quais são.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href="/tutoriais" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white">Gerenciar tutoriais</Link>
        <Link href="/onboarding-corretor" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold text-brand">Editar checklist</Link>
      </div>
    </section>}
  </div>;
}
