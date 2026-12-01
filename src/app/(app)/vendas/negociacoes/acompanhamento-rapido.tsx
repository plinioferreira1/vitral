import { BotaoEnviar } from "@/components/botao-enviar";
import {
  INPUT_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from "@/components/ui/styles";
import type { Negociacao } from "@/lib/negociacoes/regras";
import { registrarAcompanhamento } from "./actions";

const ATALHOS = [
  { dias: 1, rotulo: "Amanhã" },
  { dias: 3, rotulo: "+3 dias" },
  { dias: 7, rotulo: "+7 dias" },
];

/** Botões de adiar o próximo contato (mantêm a próxima ação). Uso em listas. */
export function AdiarContato({
  n,
  compacto = false,
}: {
  n: Pick<Negociacao, "id" | "atualizado_em" | "cliente_nome">;
  compacto?: boolean;
}) {
  return (
    <form
      action={registrarAcompanhamento}
      className="flex flex-wrap items-center gap-1.5"
      aria-label={`Reagendar contato com ${n.cliente_nome}`}
    >
      <input type="hidden" name="id" value={n.id} />
      <input type="hidden" name="versao" value={n.atualizado_em} />
      {!compacto && (
        <span className="text-xs font-medium text-ink-muted">Reagendar:</span>
      )}
      {ATALHOS.map((a) => (
        <BotaoEnviar
          key={a.dias}
          name="dias"
          value={String(a.dias)}
          title={`Próximo contato ${a.rotulo.toLowerCase()}`}
          className="inline-flex min-h-9 items-center rounded-lg border border-border/80 bg-surface px-2.5 text-xs font-medium text-ink-muted transition hover:border-brand/40 hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          {a.rotulo}
        </BotaoEnviar>
      ))}
    </form>
  );
}

/**
 * Registro rápido do próximo passo na página da negociação: próxima ação +
 * data, sem abrir o formulário completo. Os atalhos de dias gravam a ação
 * digitada junto.
 */
export function RegistrarProximoPasso({ n }: { n: Negociacao }) {
  return (
    <form action={registrarAcompanhamento} className="space-y-3">
      <input type="hidden" name="id" value={n.id} />
      <input type="hidden" name="versao" value={n.atualizado_em} />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="rapido_proxima_acao" className="block text-sm font-medium">
            Próxima ação
          </label>
          <input
            id="rapido_proxima_acao"
            name="proxima_acao"
            maxLength={500}
            defaultValue={n.proxima_acao}
            placeholder="Ex.: ligar para saber da contraproposta"
            className={INPUT_CLASS}
          />
        </div>
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="rapido_data" className="block text-sm font-medium">
            Data do contato
          </label>
          <input
            id="rapido_data"
            name="data_acompanhamento"
            type="date"
            min="2000-01-01"
            max="2100-12-31"
            defaultValue={n.data_acompanhamento ?? ""}
            className={INPUT_CLASS}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <BotaoEnviar className={PRIMARY_BUTTON_CLASS} textoEnviando="Salvando…">
          Salvar próximo passo
        </BotaoEnviar>
        <span className="text-xs text-ink-muted">ou agendar para</span>
        {ATALHOS.map((a) => (
          <BotaoEnviar
            key={a.dias}
            name="dias"
            value={String(a.dias)}
            className={SECONDARY_BUTTON_CLASS}
          >
            {a.rotulo}
          </BotaoEnviar>
        ))}
      </div>
    </form>
  );
}
