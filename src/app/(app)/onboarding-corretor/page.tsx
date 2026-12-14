import { PainelDetalheV08 } from "@/components/detalhe-v08";
import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { ContextoConfiguracao } from "@/components/contexto-configuracao";
import { createClient } from "@/lib/supabase/server";
import {
  adicionarEtapaOnboarding,
  editarEtapaOnboarding,
  removerEtapaOnboarding,
} from "./actions";
import { BotaoEnviar } from "@/components/botao-enviar";

interface EtapaRow {
  id: string;
  nome: string;
  descricao: string | null;
  link: string | null;
  ordem: number;
}

export default async function OnboardingCorretorPage() {
  const supabase = await createClient();
  const { data: etapas } = await supabase
    .from("onboarding_etapas")
    .select("id, nome, descricao, link, ordem")
    .order("ordem", { ascending: true });

  const rows = (etapas ?? []) as EtapaRow[];

  return (
    <div className="mx-auto w-full min-w-0 space-y-6">
      <ContextoConfiguracao />
      <CabecalhoPagina destaque titulo="Checklist de primeiros passos" descricao={<> Checklist de primeiros passos que aparece na Central de ajuda. Cada item pode ter um link
          que leva direto pra tela certa.
         </>} />

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <PainelDetalheV08 titulo="Novo passo" tom="marca">
      <form action={adicionarEtapaOnboarding} className="v08-form space-y-3">
        <input
          name="nome"
          required
          placeholder="Nome do passo"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand"
        />
        <textarea
          name="descricao"
          rows={2}
          placeholder="Descrição (opcional)"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand"
        />
        <input
          name="link"
          placeholder="Link (opcional, ex: /termos-visita)"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand"
        />
        <BotaoEnviar
          className="min-h-11 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Adicionar
        </BotaoEnviar>
      </form>
      </PainelDetalheV08>

      <PainelDetalheV08 titulo="Etapas cadastradas" tom="azul">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-ink-muted">Nenhum passo cadastrado.</p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((e) => (
              <li key={e.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-ink">{e.nome}</p>
                    {e.descricao && <p className="text-xs text-ink-muted">{e.descricao}</p>}
                    {e.link && <p className="text-xs text-brand">{e.link}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <details key={`${e.id}-${e.nome}-${e.descricao}-${e.link}`} className="relative">
                      <summary className="cursor-pointer list-none rounded-md p-1.5 text-ink-muted hover:bg-background">
                        ✎
                      </summary>
                      <form
                        action={editarEtapaOnboarding}
                        className="absolute right-0 z-10 mt-1 w-72 space-y-2 rounded-md border border-border bg-surface p-3 shadow-md"
                      >
                        <input type="hidden" name="id" value={e.id} />
                        <input
                          name="nome"
                          defaultValue={e.nome}
                          className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                        />
                        <textarea
                          name="descricao"
                          rows={2}
                          defaultValue={e.descricao ?? ""}
                          className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                        />
                        <input
                          name="link"
                          defaultValue={e.link ?? ""}
                          className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                        />
                        <BotaoEnviar
                          className="w-full rounded-md bg-brand px-2 py-1.5 text-xs font-medium text-white hover:opacity-90"
                        >
                          Salvar
                        </BotaoEnviar>
                      </form>
                    </details>
                    <form action={removerEtapaOnboarding}>
                      <input type="hidden" name="id" value={e.id} />
                      <BotaoEnviar
                        aria-label={`Remover ${e.nome}`}
                        className="rounded-md p-1.5 text-ink-muted hover:bg-background hover:text-rose-600"
                      >
                        🗑
                      </BotaoEnviar>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PainelDetalheV08>
      </div>
    </div>
  );
}
