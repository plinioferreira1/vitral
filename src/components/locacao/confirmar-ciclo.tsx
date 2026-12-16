import { concluirCiclo } from "@/app/(app)/locacao/operacao/actions";
import { BotaoEnviar } from "@/components/botao-enviar";
import { somarDiasISO, type RevisaoLocacao } from "@/lib/inicio-v08";

export function ConfirmarCiclo({ item, renovacao }: { item: RevisaoLocacao; renovacao: boolean }) {
  return <details className="mb-2 text-xs text-ink">
    <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-white px-3 font-semibold text-brand hover:bg-brand-soft">
      {renovacao ? "Renovado" : "Reajustado"}
    </summary>
    <form action={concluirCiclo} className="mt-1 flex flex-wrap items-end gap-3 rounded-lg bg-background p-3">
      <input type="hidden" name="contrato_id" value={item.id}/>
      <input type="hidden" name="tipo" value={renovacao ? "renovacao" : "reajuste"}/>
      <input type="hidden" name="referencia" value={item.data}/>
      {renovacao ? <label className="min-w-0 flex-1 basis-44 font-medium">Novo fim da vigência
        <input required type="date" name="novo_fim" min={somarDiasISO(item.data, 1)}
          className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-white px-2 text-base"/>
      </label> : <fieldset className="grid w-full min-w-0 gap-2 sm:grid-cols-2">
        <label>Aluguel anterior (R$)
          <input required type="number" min="0.01" step="0.01" name="anterior" defaultValue={item.aluguel??""}
            className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-white px-2 text-base"/>
        </label>
        <label>Novo aluguel (R$)
          <input required type="number" min="0.01" step="0.01" name="novo"
            className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-white px-2 text-base"/>
        </label>
        <p className="sm:col-span-2">Ao confirmar, o Vitral atualiza o aluguel agora e guarda os dois valores no histórico.</p>
      </fieldset>}
      <BotaoEnviar className="min-h-11 rounded-lg bg-brand px-3 font-semibold text-white">
        {renovacao ? "Confirmar renovação" : "Confirmar reajuste"}
      </BotaoEnviar>
      {!renovacao&&<BotaoEnviar name="somente_registro" value="sim" formNoValidate className="min-h-11 px-2 text-xs font-semibold text-brand underline">
        Só marcar como reajustado, sem alterar o aluguel
      </BotaoEnviar>}
    </form>
  </details>;
}
