import { ArrowRight } from "lucide-react";
import { AcessoV08, INPUT_ACESSO, BOTAO_ACESSO } from "@/components/acesso-v08";
import { redefinirSenha } from "@/app/login/actions";
import { BotaoEnviar } from "@/components/botao-enviar";

export default async function RedefinirSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;

  return (
    <AcessoV08
      titulo="Atualizar acesso"
      descricao="Escolha uma senha com pelo menos 6 caracteres para continuar usando o Vitral."
      rodape="Depois de salvar, entre novamente com sua nova senha."
    >
      {erro && (
        <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
          {erro}
        </p>
      )}

      <form action={redefinirSenha} className="space-y-5">
        <div>
          <label htmlFor="nova-senha" className="mb-1.5 block text-xs font-semibold text-ink-muted">Nova senha</label>
          <input
            id="nova-senha"
            autoComplete="new-password"
            type="password"
            name="senha"
            required
            minLength={6}
            className={INPUT_ACESSO}
            placeholder="Digite a nova senha"
          />
        </div>
        <BotaoEnviar
          className={BOTAO_ACESSO}
          textoEnviando="Salvando..."
        >
          <span className="inline-flex items-center justify-center gap-2">
            Salvar nova senha
            <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
          </span>
        </BotaoEnviar>
      </form>
      <a href="/login" className="mt-4 flex min-h-11 items-center justify-center rounded-lg text-sm font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">
        Voltar para o login
      </a>
    </AcessoV08>
  );
}
