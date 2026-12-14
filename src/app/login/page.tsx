import { ArrowRight } from "lucide-react";
import { AcessoV08, INPUT_ACESSO, BOTAO_ACESSO } from "@/components/acesso-v08";
import { createClient } from "@/lib/supabase/server";
import { entrar, cadastrar, esqueciSenha } from "./actions";
import { BotaoEnviar } from "@/components/botao-enviar";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    erro?: string;
    modo?: string;
    enviado?: string;
    redefinida?: string;
    convite?: string;
  }>;
}) {
  const params = await searchParams;
  const modoEsqueci = params.modo === "esqueci";
  const erro = params.erro;

  let convite: { email: string; valido: boolean; nomeEmpresa: string } | null = null;
  if (params.convite) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("convite_validar", { p_token: params.convite }).maybeSingle();
    const conviteData = data as { email: string; valido: boolean; nome_empresa: string } | null;
    if (conviteData) {
      convite = { email: conviteData.email, valido: conviteData.valido, nomeEmpresa: conviteData.nome_empresa };
    }
  }

  const modoCadastro = !!params.convite;
  const tituloCard = modoEsqueci ? "Recuperar senha" : modoCadastro ? "Criar acesso" : "Entrar no Vitral";
  const descricaoCard = modoEsqueci
    ? "Informe seu e-mail para receber um link seguro de redefinição."
    : modoCadastro
      ? "Complete seu cadastro para acessar o ambiente da Sacra."
      : "Acesse o painel de gestão da Sacra Netimóveis.";

  return (
    <AcessoV08
      titulo={tituloCard}
      descricao={descricaoCard}
      rodape={!modoEsqueci && modoCadastro && convite?.valido
        ? "Esse convite é individual e só funciona até a criação da sua conta."
        : !modoCadastro && !modoEsqueci
          ? "Problemas para acessar? Solicite suporte a um administrador da Sacra."
          : undefined}
    >
      {modoEsqueci ? (
        <>
          {params.enviado && (
            <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
              Se esse e-mail estiver cadastrado, enviamos um link pra redefinir a senha.
            </p>
          )}

          {erro && (
            <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
              {erro}
            </p>
          )}

          <form action={esqueciSenha} className="space-y-5">
            <div>
              <label htmlFor="email-recuperacao" className="mb-1.5 block text-xs font-semibold text-ink-muted">E-mail</label>
              <input id="email-recuperacao" type="email" name="email" autoComplete="email" required className={INPUT_ACESSO} placeholder="voce@empresa.com" />
            </div>
            <BotaoEnviar
              className={BOTAO_ACESSO}
              textoEnviando="Enviando..."
            >
              Enviar link de redefinição
            </BotaoEnviar>
          </form>

          <a href="/login" className="mt-4 flex min-h-11 items-center justify-center rounded-lg text-sm font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">
            Voltar para o login
          </a>
        </>
      ) : (
        <>
          {modoCadastro && convite?.nomeEmpresa && (
            <p className="mb-4 rounded-lg border border-gold-soft bg-gold-soft/55 px-3 py-2.5 text-sm font-medium text-[#241512]">
              Convite para {convite.nomeEmpresa}
            </p>
          )}

          {params.redefinida && (
            <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
              Senha redefinida com sucesso. Entre com a nova senha.
            </p>
          )}

          {erro && (
            <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
              {erro}
            </p>
          )}

          {modoCadastro && !convite?.valido ? (
            <>
              <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
                Esse link de convite não é válido ou já expirou. Peça um novo link pra quem já usa o sistema.
              </p>
              <a href="/login" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">
                Ir para o login
              </a>
            </>
          ) : (
            <form action={modoCadastro ? cadastrar : entrar} className="space-y-5">
              {modoCadastro && <input type="hidden" name="convite" value={params.convite} />}
              {modoCadastro && (
                <div>
                  <label htmlFor="nome-cadastro" className="mb-1.5 block text-xs font-semibold text-ink-muted">Nome</label>
                  <input id="nome-cadastro" name="nome" autoComplete="name" required className={INPUT_ACESSO} placeholder="Seu nome" />
                </div>
              )}
              <div>
                <label htmlFor="email-acesso" className="mb-1.5 block text-xs font-semibold text-ink-muted">E-mail</label>
                <input
                  id="email-acesso"
                  autoComplete="email"
                  type="email"
                  name="email"
                  required
                  readOnly={modoCadastro}
                  defaultValue={modoCadastro ? (convite?.email ?? "") : undefined}
                  className={`${INPUT_ACESSO} ${modoCadastro ? "bg-background text-ink-muted" : ""}`}
                  placeholder="voce@empresa.com"
                />
              </div>
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3">
                  <label htmlFor="senha-acesso" className="block text-xs font-semibold text-ink-muted">Senha</label>
                  {!modoCadastro && (
                    <a href="/login?modo=esqueci" className="inline-flex min-h-11 items-center text-xs font-semibold text-brand hover:underline sm:min-h-0">
                      Esqueci minha senha
                    </a>
                  )}
                </div>
                <input
                  id="senha-acesso"
                  autoComplete={modoCadastro ? "new-password" : "current-password"}
                  type="password"
                  name="senha"
                  required
                  minLength={6}
                  className={INPUT_ACESSO}
                  placeholder="Digite sua senha"
                />
              </div>
              <BotaoEnviar
                className={BOTAO_ACESSO}
                textoEnviando={modoCadastro ? "Criando conta..." : "Entrando..."}
              >
                <span className="inline-flex items-center justify-center gap-2">
                  {modoCadastro ? "Criar conta" : "Entrar"}
                  <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
                </span>
              </BotaoEnviar>
            </form>
          )}
        </>
      )}
    </AcessoV08>
  );
}
