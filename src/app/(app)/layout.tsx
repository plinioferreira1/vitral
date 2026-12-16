import { montarMenu } from "@/lib/menu";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { sair } from "@/app/login/actions";
import { AppShell } from "./app-shell";
import { getPermissoesUsuario } from "@/lib/permissoes";
import { getUsuarioAtual } from "@/lib/usuario-atual";
import { cookies } from "next/headers";
import { COOKIE_AVISO, lerAviso } from "@/lib/aviso";
import { AvisoTela } from "@/components/aviso-tela";
import { VigiaAcoes } from "@/components/vigia-acoes";
import { RegistrarAppInstalado } from "@/components/registrar-app-instalado";
import { TopBar, type NotificacaoTopBar } from "@/components/topbar";
import { hojeISO } from "@/lib/data-br";
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { limparTodasNotificacoes } from "./notificacoes/actions";
import { liberadoParaNivel } from "@/lib/em-finalizacao";
import { Suspense } from "react";
import { comPrazo } from "@/lib/com-prazo";
import { etapaDaPessoa } from "@/lib/responsabilidade";

const PRAZO_NOTIFICACOES_MS = 4000;

async function TopBarComDados({ hoje, nivelAcesso }: { hoje: string; nivelAcesso: string }) {
  const supabase = await createClient();
  const { user, usuario } = await getUsuarioAtual();
  const limiteNotificacoes = format(addDays(parseISO(hoje), 7), "yyyy-MM-dd");
  // As notificações são acessórias: se o banco demorar, o cabeçalho aparece sem
  // elas em vez de segurar a tela. Sem esse prazo, depois de qualquer gravação a
  // página ficava "Salvando…" esperando este trecho ser recalculado.
  const { valor: [etapasNotificacao, avisosFerias, notificacoesDispensadas, lembretesVendas, demandasNovas, demandasAbertas], noPrazo } = await comPrazo(
    Promise.all([
      supabase
        .from("etapas")
        .select(
          "id, nome, data_prevista, processo_id, responsavel_id, processos!inner(id, status, numero_processo, responsavel_id, imoveis(endereco))",
        )
        .in("status", ["pendente", "em_andamento"])
        .lte("data_prevista", limiteNotificacoes)
        .not("processos.status", "in", "(concluido,cancelado,arquivado)")
        .order("data_prevista", { ascending: true })
        // Filtrado abaixo pelo responsável; margem para não cortar os da pessoa.
        .limit(400),
      liberadoParaNivel("ferias", nivelAcesso)
        ? supabase
            .from("ferias_notificacoes")
            .select("id, solicitacao_id, titulo, mensagem, criado_em")
            .is("lida_em", null)
            .order("criado_em", { ascending: false })
            .limit(20)
        : Promise.resolve({
            data: [] as {
              id: string;
              solicitacao_id: string | null;
              titulo: string;
              mensagem: string;
              criado_em: string;
            }[],
          }),
      supabase.from("notificacoes_dispensadas").select("etapa_id, data_prevista"),
      // lembretes de vendas (intermediária próxima, fim de contrato) gerados pela rotina diária
      supabase
        .from("vendas_lembretes")
        .select("id, processo_id, tipo, marco, titulo, mensagem, criado_em, etapas ( status ), processos ( status )")
        .is("lida_em", null)
        .order("criado_em", { ascending: false })
        .limit(20),
      user ? supabase.from("demandas_notificacoes")
        .select("id,demanda_id,titulo,mensagem,criada_em")
        .eq("destinatario_id",user.id)
        .is("lida_em",null)
        .order("criada_em",{ascending:false})
        .limit(15)
        : Promise.resolve({data:[] as {id:string;demanda_id:string;titulo:string;mensagem:string;criada_em:string}[]}),
      user ? supabase.from("demandas")
        .select("id,titulo,prazo,prioridade")
        .neq("status","concluida")
        .eq("responsavel_id",user.id)
        .order("prazo",{ascending:true,nullsFirst:false}).limit(10)
        : Promise.resolve({data:[] as {id:string;titulo:string;prazo:string|null;prioridade:string}[]}),
    ]).then(([etapas, ferias, dispensadas, lembretes, demandas, abertas]) =>
      [etapas.data, ferias.data, dispensadas.data, lembretes.data, demandas.data, abertas.data] as const),
    PRAZO_NOTIFICACOES_MS,
    [null, null, null, null, null, null] as const,
  );
  if (!noPrazo) console.error(`cabecalho: notificações passaram de ${PRAZO_NOTIFICACOES_MS} ms e foram omitidas`);

  const chavesDispensadas = new Set(
    (notificacoesDispensadas ?? []).map(
      (notificacao) => `${notificacao.etapa_id}:${notificacao.data_prevista}`,
    ),
  );

  // Prazos de etapas: só os da pessoa (responsável pela etapa ou pelo
  // processo). Antes apareciam todos os que ela conseguia ver.
  const notificacoes: NotificacaoTopBar[] = (etapasNotificacao ?? [])
    .filter(
      (etapa) =>
        !!user &&
        etapaDaPessoa(etapa, etapa.processos as unknown as { responsavel_id: string | null }, user.id) &&
        !chavesDispensadas.has(`${etapa.id}:${etapa.data_prevista}`),
    )
    .map((etapa) => {
      const processo = etapa.processos as unknown as {
        id: string;
        numero_processo: string;
        imoveis: { endereco: string } | null;
      };
      const dias = differenceInCalendarDays(
        parseISO(etapa.data_prevista!),
        parseISO(hoje),
      );
      return {
        id: etapa.id,
        origem: "etapa",
        dataPrevista: etapa.data_prevista!,
        processoId: processo.id,
        etapa: etapa.nome,
        contexto: processo.imoveis?.endereco ?? processo.numero_processo,
        prazo:
          dias < 0
            ? `Venceu há ${Math.abs(dias)} dia${Math.abs(dias) === 1 ? "" : "s"} · ${format(parseISO(etapa.data_prevista!), "dd/MM/yyyy")}`
            : dias === 0
              ? `Vence hoje · ${format(parseISO(etapa.data_prevista!), "dd/MM/yyyy")}`
              : `Vence em ${dias} dia${dias === 1 ? "" : "s"} · ${format(parseISO(etapa.data_prevista!), "dd/MM/yyyy")}`,
        tipo: dias < 0 ? "atrasada" : dias === 0 ? "hoje" : "proxima",
      } as NotificacaoTopBar;
    });

  for (const aviso of [...(avisosFerias ?? [])].reverse()) {
    notificacoes.unshift({
      origem: "ferias",
      id: aviso.id,
      processoId: "",
      etapa: aviso.titulo,
      contexto: aviso.mensagem,
      prazo: `Férias · ${format(new Date(aviso.criado_em), "dd/MM/yyyy")}`,
      tipo: "proxima",
      href: aviso.solicitacao_id ? `/ferias/${aviso.solicitacao_id}` : "/ferias",
    });
  }

  // Lembretes de vendas ficam no topo; somem sozinhos quando a etapa é concluída ou a venda encerra.
  const lembretesAbertos = (lembretesVendas ?? []).filter((l) => {
    const etapa = l.etapas as unknown as { status: string } | null;
    const processo = l.processos as unknown as { status: string } | null;
    if (etapa?.status === "concluida") return false;
    return !processo || !["concluido", "cancelado", "arquivado"].includes(processo.status);
  });
  for (const l of [...lembretesAbertos].reverse()) {
    notificacoes.unshift({
      origem: "vendas",
      id: l.id,
      processoId: l.processo_id,
      etapa: l.titulo,
      contexto: l.mensagem,
      prazo: l.tipo === "intermediaria" ? "Lembrete · intermediária" : "Lembrete · fim do contrato",
      tipo: l.tipo === "intermediaria" || l.marco <= 7 ? "hoje" : "proxima",
      href: `/processos/${l.processo_id}`,
    });
  }

  for (const aviso of [...(demandasNovas ?? [])].reverse()) {
    notificacoes.unshift({
      origem: "demanda",
      id: aviso.id,
      processoId: "",
      etapa: aviso.titulo,
      contexto: aviso.mensagem,
      prazo: "Demanda da equipe",
      tipo: "proxima",
      href: `/demandas/${aviso.demanda_id}`,
    });
  }

  const dataHojeBruta = format(
    new Date(`${hoje}T00:00:00`),
    "EEEE, d 'de' MMMM 'de' yyyy",
    { locale: ptBR },
  );
  const dataHojeFormatada =
    dataHojeBruta.charAt(0).toUpperCase() + dataHojeBruta.slice(1);

  return (
    <TopBar
      dataFormatada={dataHojeFormatada}
      notificacoes={notificacoes}
      totalNotificacoes={notificacoes.length}
      limparTodasAction={limparTodasNotificacoes}
      usuarioId={user?.id ?? ""}
      demandasEntrada={demandasAbertas ?? []}
      usuarioNome={usuario?.nome ?? ""}
      dadosEntradaDisponiveis={noPrazo}
    />
  );
}

function TopBarCarregando() {
  return (
    <div className="flex h-11 items-center gap-3" aria-label="Carregando cabeçalho" aria-busy="true">
      <div className="h-11 min-w-0 flex-1 animate-pulse rounded-lg bg-border/45" />
      <div className="h-11 w-11 animate-pulse rounded-lg bg-border/45" />
      <div className="hidden h-11 w-56 animate-pulse rounded-lg bg-border/45 sm:block" />
    </div>
  );
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { user, usuario } = await getUsuarioAtual();

  if (!user) redirect("/login");
  if (usuario?.ativo === false) redirect("/acesso-desativado");
  if (!usuario?.tenant_id) redirect("/onboarding");

  const hoje = hojeISO();

  // O menu depende destes dois dados. As notificações são carregadas em uma
  // Suspense separada abaixo, para não atrasarem a navegação nem o conteúdo.
  const [{ data: tenant }, permissoes] = await Promise.all([
    supabase
      .from("tenants")
      .select("nome")
      .eq("id", usuario.tenant_id)
      .single(),
    getPermissoesUsuario(supabase, user.id, usuario.nivel_acesso),
  ]);

  const navItems = montarMenu(permissoes);

  // Aviso deixado pela última ação (sucesso/erro), se houver.
  const aviso = lerAviso((await cookies()).get(COOKIE_AVISO)?.value);

  return (
    <div className="flex min-h-screen flex-1 flex-col md:flex-row">
      <AppShell
        navItems={navItems}
        tenantName={tenant?.nome ?? "Vitral"}
        userName={usuario.nome}
        userPerfil={usuario.perfil}
        userCargo={usuario.cargo}
        userFoto={usuario.foto_url}
        sairAction={sair}
      />

      <AvisoTela aviso={aviso} />
      <VigiaAcoes />
      <RegistrarAppInstalado />

      <main className="min-w-0 flex-1">
        <div className="app-content mx-auto w-full min-w-0 px-4 py-4 sm:px-6 sm:py-5">
          <div className="mb-4">
            <Suspense fallback={<TopBarCarregando />}>
              <TopBarComDados hoje={hoje} nivelAcesso={usuario.nivel_acesso} />
            </Suspense>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
