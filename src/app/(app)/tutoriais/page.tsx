import { CabecalhoPagina } from "@/components/cabecalho-pagina";
import { INPUT_CLASS } from "@/components/ui/styles";
import { ContextoConfiguracao } from "@/components/contexto-configuracao";
import { createClient } from "@/lib/supabase/server";
import { adicionarTutorial, editarTutorial, removerTutorial } from "./actions";
import { BotaoEnviar } from "@/components/botao-enviar";
import { ASSUNTOS, titulosRepetidos } from "@/lib/ajuda/topicos";
import { GUIAS_FIXOS } from "@/lib/ajuda/guias";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import Link from "next/link";

interface TutorialRow {
  id: string;
  categoria: string;
  tipo: string;
  titulo: string;
  descricao: string | null;
  conteudo: string | null;
  link: string | null;
  ordem: number;
}

const campoClasse = INPUT_CLASS;

export default async function TutoriaisPage() {
  const supabase = await createClient();
  const { data: tutoriaisRaw } = await supabase
    .from("tutoriais")
    .select("id, categoria, tipo, titulo, descricao, conteudo, link, ordem")
    .order("categoria", { ascending: true })
    .order("ordem", { ascending: true });

  const tutoriais = (tutoriaisRaw ?? []) as TutorialRow[];
  const categorias = Array.from(new Set(tutoriais.map((t) => t.categoria)));
  const repetidos = titulosRepetidos(tutoriais, GUIAS_FIXOS);

  return (
    <div className="mx-auto w-full min-w-0 space-y-6">
      <ContextoConfiguracao />
      <CabecalhoPagina titulo="Gerenciar tutoriais" descricao={<> Tutoriais de como usar o Vitral, organizados por assunto. Aparecem pra todo mundo na Central de ajuda, com busca. Pode ser um vídeo
          (cola o link do YouTube, Loom, Drive etc.) ou um texto escrito direto aqui.
         </>} acao={<Link href="/corretor#biblioteca" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium text-brand hover:bg-background">Ver a Central de ajuda</Link>} />
      {repetidos.size > 0 && (
        <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          {repetidos.size === 1 ? "1 tutorial tem" : `${repetidos.size} tutoriais têm`} título repetido e não aparece{repetidos.size === 1 ? "" : "m"} na Central (marcado{repetidos.size === 1 ? "" : "s"} abaixo). Renomeie ou remova para evitar conteúdo duplicado.
        </p>
      )}

      <form
        action={adicionarTutorial}
        className="v08-card v08-marca min-w-0 space-y-3 rounded-2xl border border-border/70 bg-surface p-4 shadow-sm"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Novo tutorial
        </p>
        <div className="grid grid-cols-2 gap-3">
          <select name="categoria" required defaultValue="" aria-label="Assunto" className={campoClasse}>
            <option value="" disabled>
              Assunto
            </option>
            {ASSUNTOS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select name="tipo" defaultValue="texto" aria-label="Tipo" className={campoClasse}>
            <option value="texto">Texto</option>
            <option value="video">Vídeo</option>
          </select>
        </div>
        <input name="titulo" required maxLength={200} placeholder="Título" aria-label="Título" className={campoClasse} />
        <input
          name="descricao"
          aria-label="Descrição curta"
          placeholder="Descrição curta (opcional)"
          className={campoClasse}
        />
        <input
          name="link"
          aria-label="Link"
          placeholder="Link do vídeo (se for vídeo) — YouTube, Loom, Drive..."
          className={campoClasse}
        />
        <textarea
          name="conteudo"
          rows={4}
          aria-label="Texto do tutorial"
          placeholder="Texto do tutorial (se for texto)"
          className={campoClasse}
        />
        <input
          name="ordem"
          type="number"
          defaultValue={0}
          placeholder="Ordem"
          aria-label="Ordem de exibição"
          className={`${campoClasse} max-w-[120px]`}
        />
        <BotaoEnviar
          className="min-h-11 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Adicionar tutorial
        </BotaoEnviar>
      </form>

      {categorias.length === 0 ? (
        <p className="rounded-2xl border border-border/70 bg-surface p-6 text-center text-sm text-ink-muted shadow-sm">
          Nenhum tutorial cadastrado ainda.
        </p>
      ) : (
        categorias.map((categoria) => (
          <div key={categoria} className="v08-card v08-azul min-w-0 rounded-2xl border border-border/70 bg-surface shadow-sm">
            <p className="border-b border-border px-4 py-3 text-sm font-semibold text-ink">
              {categoria}
            </p>
            <ul className="divide-y divide-border">
              {tutoriais
                .filter((t) => t.categoria === categoria)
                .map((t) => (
                  <li key={t.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm text-ink">
                          {t.titulo}{" "}
                          <span className="text-xs text-ink-muted">
                            ({t.tipo === "video" ? "vídeo" : "texto"})
                          </span>
                        </p>
                        {t.descricao && <p className="text-xs text-ink-muted">{t.descricao}</p>}
                        {t.link && <p className="truncate text-xs text-brand">{t.link}</p>}
                        {repetidos.has(t.id) && <p className="mt-1 text-xs font-medium text-amber-800">{repetidos.get(t.id)}</p>}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <details
                          key={`tutorial-${t.id}-${t.titulo}-${t.categoria}-${t.tipo}-${t.descricao}-${t.link}-${t.conteudo}-${t.ordem}`}
                          className="relative"
                        >
                          <summary aria-label={`Editar ${t.titulo}`} title="Editar" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-md text-ink-muted hover:bg-background">
                            ✎
                          </summary>
                          <form
                            action={editarTutorial}
                            className="absolute right-0 z-10 mt-1 w-[min(20rem,calc(100vw-2.5rem))] space-y-2 rounded-md border border-border bg-surface p-3 shadow-md"
                          >
                            <input type="hidden" name="id" value={t.id} />
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                name="categoria"
                                defaultValue={t.categoria}
                                aria-label="Assunto"
                                className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                              >
                                {!(ASSUNTOS as readonly string[]).includes(t.categoria) && (
                                  <option value={t.categoria} disabled>
                                    {t.categoria} (escolha um assunto)
                                  </option>
                                )}
                                {ASSUNTOS.map((a) => (
                                  <option key={a} value={a}>
                                    {a}
                                  </option>
                                ))}
                              </select>
                              <select
                                name="tipo"
                                defaultValue={t.tipo}
                                className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                              >
                                <option value="texto">Texto</option>
                                <option value="video">Vídeo</option>
                              </select>
                            </div>
                            <input
                              name="titulo"
                              defaultValue={t.titulo}
                              className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                            />
                            <input
                              name="descricao"
                              defaultValue={t.descricao ?? ""}
                              placeholder="Descrição curta"
                              className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                            />
                            <input
                              name="link"
                              defaultValue={t.link ?? ""}
                              placeholder="Link do vídeo"
                              className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                            />
                            <textarea
                              name="conteudo"
                              rows={3}
                              defaultValue={t.conteudo ?? ""}
                              placeholder="Texto do tutorial"
                              className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                            />
                            <input
                              name="ordem"
                              type="number"
                              defaultValue={t.ordem}
                              className="w-20 rounded-md border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-brand"
                            />
                            <BotaoEnviar
                              className="w-full rounded-md bg-brand px-2 py-1.5 text-xs font-medium text-white hover:opacity-90"
                            >
                              Salvar
                            </BotaoEnviar>
                          </form>
                        </details>
                        <form action={removerTutorial}>
                          <input type="hidden" name="id" value={t.id} />
                          <BotaoComConfirmacao
                            mensagem={`Remover o tutorial "${t.titulo}"? Ele sai da Central de ajuda.`}
                            aria-label={`Remover ${t.titulo}`}
                            title="Remover"
                            className="flex h-11 w-11 items-center justify-center rounded-md text-ink-muted hover:bg-background hover:text-rose-600"
                          >
                            🗑
                          </BotaoComConfirmacao>
                        </form>
                      </div>
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}
