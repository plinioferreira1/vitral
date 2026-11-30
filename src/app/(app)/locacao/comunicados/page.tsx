import { redirect } from "next/navigation";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { montarDestinatarios } from "@/lib/locacao/comunicados";
import { carregarContratosComunicado, contextoGestao, RESPONDER_PARA_LOCACAO } from "@/lib/locacao/comunicados-servidor";
import { createClient } from "@/lib/supabase/server";
import { Comunicados, type ItemHistorico } from "./comunicados";

export const metadata = { title: "E-mail para clientes | Vitral" };

/** E-mail em massa para inquilinos e proprietários dos contratos ativos (só gestão). */
export default async function ComunicadosPage() {
  const ctx = await contextoGestao();
  if (!ctx) redirect("/");
  const supabase = await createClient();

  const [contratos, { data: historico }] = await Promise.all([
    carregarContratosComunicado(supabase, ctx.tenantId),
    supabase
      .from("locacao_comunicados")
      .select("id, assunto, publico, criado_em, concluido_em, anexos, autor:usuarios!locacao_comunicados_criado_por_fkey ( nome ), envios:locacao_comunicado_envios ( nome, email, situacao, erro, enviado_em )")
      .eq("tenant_id", ctx.tenantId)
      .order("criado_em", { ascending: false })
      .limit(20),
  ]);
  const { destinatarios, semEmail } = montarDestinatarios(contratos);
  const condominios = [...new Set(contratos.map((c) => c.condominio).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));

  const itens: ItemHistorico[] = (historico ?? []).map((h) => ({
    id: h.id,
    assunto: h.assunto,
    publico: h.publico,
    criado_em: h.criado_em,
    concluido: !!h.concluido_em,
    anexos: Array.isArray(h.anexos) ? h.anexos.length : 0,
    autor: (h.autor as { nome: string } | null)?.nome ?? "",
    envios: (h.envios ?? []).map((e) => ({ nome: e.nome, email: e.email, situacao: e.situacao, erro: e.erro })),
  }));

  return (
    <div className="w-full min-w-0 space-y-5">
      <CabecalhoPagina
        titulo="E-mail para clientes"
        descricao={`Comunicado para inquilinos e proprietários dos contratos ativos. Cada pessoa recebe um e-mail só dela; as respostas chegam em ${RESPONDER_PARA_LOCACAO}.`}
      />
      <Comunicados destinatarios={destinatarios} semEmail={semEmail} condominios={condominios} historico={itens} emailTeste={ctx.email ?? ""} />
    </div>
  );
}
