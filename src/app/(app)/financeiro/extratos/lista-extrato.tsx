"use client";

import { useMemo, useState } from "react";
import { BotaoEnviar } from "@/components/botao-enviar";
import { BuscaOpcaoFinanceira } from "@/components/financeiro/busca-opcao";
import { SelecaoPesquisavel } from "@/components/ui/selecao-pesquisavel";
import { BotaoComConfirmacao } from "@/components/botao-com-confirmacao";
import { CARD_CLASS, INPUT_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/components/ui/styles";
import { descricaoSugerida, sugestoes, sugestoesPagos, triagemConciliacao, type LancamentoAberto, type PagoSemExtrato } from "@/lib/financeiro/extrato";
import { conciliarLinha, criarDaLinha, criarEmLote, desfazerLinha, ignorarLinha, ligarBaixaExistente, transferirDaLinha } from "./actions";

export type LinhaTela = {
  id: string;
  data: string;
  valorCentavos: number;
  descricao: string;
  status: string;
  nota: string | null;
  vinculos: string[];
};

type Opcao = { id: string; nome: string };
type Categoria = Opcao & { tipo: string };

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const dataLonga = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });

type Modo = "pago" | "conciliar" | "criar" | "transferir" | "ignorar";

export function ListaExtrato({
  linhas,
  abertos,
  pagos,
  categorias,
  unidades,
  outrasContas,
  status,
}: {
  linhas: LinhaTela[];
  abertos: LancamentoAberto[];
  pagos: PagoSemExtrato[];
  categorias: Categoria[];
  unidades: Opcao[];
  outrasContas: Opcao[];
  status: string;
}) {
  const [aberta, setAberta] = useState<string | null>(null);
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [buscaLinhas, setBuscaLinhas] = useState("");
  const [filtro, setFiltro] = useState<"todas"|"correspondencia"|"revisar"|"sem_correspondencia">("todas");
  const [confirmouLote, setConfirmouLote] = useState(false);
  const pendentes = status === "pendente";
  // Linha com pagamento já lançado (mesmo valor, data próxima) também vai para revisão, nunca para o lote.
  const triagens = useMemo(() => new Map(linhas.map(l => {
    const t = triagemConciliacao(l, abertos);
    const jaPago = t.situacao === "sem_correspondencia" && sugestoesPagos(l, pagos).length > 0;
    return [l.id, jaPago ? { situacao: "correspondencia" as const, motivo: "Já pago no Vitral", quantidade: 1 } : t];
  })), [linhas, abertos, pagos]);
  const elegiveis = linhas.filter(l => l.status === "pendente" && triagens.get(l.id)?.situacao === "sem_correspondencia");
  const visiveis = linhas.filter(l => {
    if (l.status !== status) return false;
    if (pendentes && filtro !== "todas" && triagens.get(l.id)?.situacao !== filtro) return false;
    const t = buscaLinhas.trim().toLocaleLowerCase("pt-BR");
    return !t || (descricaoSugerida(l.descricao)+" "+l.descricao+" "+l.data+" "+(l.valorCentavos/100).toFixed(2).replace(".",",")).toLocaleLowerCase("pt-BR").includes(t);
  });
  const marcadasValidas = [...marcadas].filter(id=>visiveis.some(l=>l.id===id) && elegiveis.some(l=>l.id===id));
  const selecionadas = visiveis.filter(l=>marcadasValidas.includes(l.id));
  const totalReceitas = selecionadas.filter(l=>l.valorCentavos>0).reduce((s,l)=>s+l.valorCentavos,0);
  const totalDespesas = selecionadas.filter(l=>l.valorCentavos<0).reduce((s,l)=>s+Math.abs(l.valorCentavos),0);
  const podemMarcar = visiveis.filter(l=>elegiveis.some(e=>e.id===l.id));
  const revisarTotal = linhas.filter(l=>l.status==="pendente" && triagens.get(l.id)?.situacao!=="sem_correspondencia").length;

  // Agrupamento barato, sem memoização sobre "visiveis" recriado no render.
  const porDia: { data: string; itens: LinhaTela[] }[] = [];
  for (const l of visiveis) {
    const ultimo = porDia.at(-1);
    if (ultimo?.data === l.data) ultimo.itens.push(l);
    else porDia.push({ data: l.data, itens: [l] });
  }

  if (!linhas.some(l=>l.status===status)) {
    return (
      <p className={`${CARD_CLASS} p-8 text-center text-sm text-ink-muted`}>
        {pendentes ? "Tudo conciliado nesta conta e período." : "Nenhuma linha nesta situação."}
      </p>
    );
  }

  const alternar = (id: string) =>
    setMarcadas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="space-y-4">
      {pendentes && (
        <div className={CARD_CLASS + " space-y-3 p-3 sm:p-4"}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">
              <strong className="text-ink">{elegiveis.length}</strong> sem correspondência evidente ·
              <strong className="ml-1 text-amber-700">{revisarTotal}</strong> para conferência individual
            </p>
            <p className="text-xs text-ink-muted">Sugestões não geram baixas automaticamente</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input value={buscaLinhas} onChange={e=>setBuscaLinhas(e.target.value)}
              placeholder="Buscar no extrato por nome, data ou valor"
              aria-label="Buscar movimentos do extrato" className={INPUT_CLASS + " min-w-48 flex-1"}/>
            <select value={filtro} onChange={e=>{setFiltro(e.target.value as typeof filtro);setMarcadas(new Set());setConfirmouLote(false);}}
              aria-label="Filtrar conciliação" className={INPUT_CLASS + " w-auto min-w-44"}>
              <option value="todas">Todas as pendentes</option>
              <option value="correspondencia">Possível lançamento existente</option>
              <option value="revisar">Precisa de revisão</option>
              <option value="sem_correspondencia">Sem correspondência evidente</option>
            </select>
          </div>
        </div>
      )}
      {pendentes && (
        <form action={async fd=>{await criarEmLote(fd);setMarcadas(new Set());setConfirmouLote(false);}}
          className={CARD_CLASS + " grid gap-3 p-4 md:grid-cols-2 md:items-end xl:grid-cols-4"}>
          {marcadasValidas.map(id=><input key={id} type="hidden" name="linha_id" value={id}/>)}
          <div className="flex min-h-11 flex-wrap items-center text-sm text-ink">
            <span className="num font-semibold">{marcadasValidas.length}</span> marcada(s)
            <button type="button" disabled={!podemMarcar.length}
              onClick={()=>{setMarcadas(marcadasValidas.length===podemMarcar.length?new Set():new Set(podemMarcar.map(l=>l.id)));setConfirmouLote(false);}}
              className="ml-2 text-xs font-medium text-brand hover:underline disabled:opacity-40">
              {marcadasValidas.length===podemMarcar.length&&podemMarcar.length>0?"desmarcar":"marcar elegíveis"}
            </button>
          </div>
          <div className="min-w-0">
            <label htmlFor="extrato-lote-empresa" className="mb-1 block text-xs font-medium text-ink-muted">Empresa *</label>
            <SelecaoPesquisavel id="extrato-lote-empresa" name="unidade_id" label="Empresa"
              opcoes={unidades} obrigatorio vazio="Escolha uma empresa" placeholder="Pesquisar empresa..." />
          </div>
          <BuscaOpcaoFinanceira name="categoria_despesa_id" label="Categoria das despesas"
            options={categorias.filter(c=>c.tipo==="despesa")}
            placeholder="Pesquisar categoria..." emptyLabel="Sem categoria" />
          <BuscaOpcaoFinanceira name="categoria_receita_id" label="Categoria das receitas"
            options={categorias.filter(c=>c.tipo==="receita")}
            placeholder="Pesquisar categoria..." emptyLabel="Sem categoria" />
          <div className="rounded-lg border border-border/70 bg-background/50 p-3 md:col-span-2 xl:col-span-4">
            <p className="text-sm font-semibold text-ink">Resumo da seleção</p>
            <div className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-muted">
              <span>Receitas: <strong className="num text-emerald-700">{brl(totalReceitas)}</strong></span>
              <span>Despesas: <strong className="num text-rose-700">{brl(totalDespesas)}</strong></span>
              <span>Saldo líquido: <strong className={"num "+(totalReceitas>totalDespesas?"text-emerald-700":totalDespesas>totalReceitas?"text-rose-700":"text-ink")}>{brl(totalReceitas-totalDespesas)}</strong></span>
            </div>
          </div>
          <label className="flex items-start gap-2 text-xs text-ink-muted md:col-span-2 xl:col-span-3">
            <input type="checkbox" name="confirmar_lote" value="sim" checked={confirmouLote}
              onChange={e=>setConfirmouLote(e.target.checked)}
              className="mt-0.5 size-4 shrink-0"/>
            Conferi as movimentações selecionadas e confirmo que ainda não existem lançamentos correspondentes.
          </label>
          <BotaoEnviar disabled={!marcadasValidas.length||!confirmouLote} className={PRIMARY_BUTTON_CLASS + " w-full md:col-span-2 xl:col-span-1"}>
            Criar {marcadasValidas.length} lançamento(s)
          </BotaoEnviar>
          <p className="text-xs leading-relaxed text-ink-muted md:col-span-2 xl:col-span-4">
            O lote inclui somente linhas sem correspondência evidente.
            Possíveis lançamentos existentes, investimentos e transferências exigem revisão individual.
            Cada linha aprovada cria um lançamento já pago; nenhuma linha é conciliada automaticamente.
          </p>
        </form>
      )}

      {!visiveis.length&&<p className={CARD_CLASS+" p-8 text-center text-sm text-ink-muted"}>Nenhum movimento encontrado. Altere a busca ou o filtro.</p>}
      {porDia.map((g) => (
        <section key={g.data} className={CARD_CLASS}>
          <h3 className="border-b border-border/70 px-4 py-2 text-xs font-semibold capitalize text-ink-muted">{dataLonga(g.data)}</h3>
          <ul className="divide-y divide-border/70">
            {g.itens.map((l) => (
              <li key={l.id}>
                <div className="flex items-start gap-3 px-4 py-3">
                  {pendentes && (
                    <input
                      type="checkbox"
                      aria-label="Marcar linha"
                      checked={marcadas.has(l.id)}
                      disabled={triagens.get(l.id)?.situacao!=="sem_correspondencia"}
                      title={triagens.get(l.id)?.situacao==="sem_correspondencia"?"Selecionar para criação em lote":"Abrir a linha para revisar antes de criar"}
                      onChange={() => {alternar(l.id);setConfirmouLote(false);}}
                      className="mt-1 size-5 shrink-0 accent-[var(--color-brand,#7c3aed)] disabled:cursor-not-allowed disabled:opacity-30"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setAberta(aberta === l.id ? null : l.id)}
                    aria-expanded={aberta === l.id}
                    className="flex min-h-11 min-w-0 flex-1 flex-wrap items-start justify-between gap-x-4 gap-y-1 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm text-ink">{descricaoSugerida(l.descricao)}</span>
                      <span className="block text-xs text-ink-muted">
                        {dataBR(l.data)} · {l.descricao.split(":")[0]}
                        {l.vinculos.length > 0 && <> · {l.vinculos.join(", ")}</>}
                        {l.nota && <> · {l.nota}</>}
                      </span>
                      {pendentes&&triagens.get(l.id)?.situacao!=="sem_correspondencia"&&(
                        <span className="mt-1 inline-block rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          {triagens.get(l.id)?.motivo}
                        </span>
                      )}
                    </span>
                    <span className={`num shrink-0 text-sm font-semibold ${l.valorCentavos > 0 ? "text-emerald-700" : l.valorCentavos < 0 ? "text-rose-700" : "text-ink"}`}>
                      {brl(l.valorCentavos)}
                    </span>
                  </button>
                </div>
                {aberta === l.id && (
                  <div className="border-t border-border/70 bg-background/60 px-4 py-4">
                    {pendentes ? (
                      <Tratar
                        linha={l}
                        abertos={abertos}
                        pagos={pagos}
                        categorias={categorias}
                        unidades={unidades}
                        outrasContas={outrasContas}
                        aoConcluir={() => setAberta(null)}
                      />
                    ) : (
                      <form action={desfazerLinha} className="flex flex-wrap items-center gap-3">
                        <input type="hidden" name="linha_id" value={l.id} />
                        <p className="flex-1 text-sm text-ink-muted">
                          {l.status === "ignorado"
                            ? "Esta linha ficou de fora."
                            : "Desfazer volta a linha para \"a conciliar\": pagamento que já estava lançado só é desligado; baixa, transferência ou lançamento criados por esta linha são apagados."}
                        </p>
                        <BotaoComConfirmacao mensagem="Voltar esta linha para 'a conciliar'?" className={SECONDARY_BUTTON_CLASS}>
                          Desfazer
                        </BotaoComConfirmacao>
                      </form>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Tratar({
  linha,
  abertos,
  pagos,
  categorias,
  unidades,
  outrasContas,
  aoConcluir,
}: {
  linha: LinhaTela;
  abertos: LancamentoAberto[];
  pagos: PagoSemExtrato[];
  categorias: Categoria[];
  unidades: Opcao[];
  outrasContas: Opcao[];
  aoConcluir: () => void;
}) {
  const tipo = linha.valorCentavos > 0 ? "receita" : "despesa";
  const sugeridos = useMemo(() => sugestoes(linha, abertos), [linha, abertos]);
  const triagem = useMemo(() => triagemConciliacao(linha, abertos), [linha, abertos]);
  const pagosSugeridos = useMemo(() => sugestoesPagos(linha, pagos), [linha, pagos]);
  const [pagoEscolhido, setPagoEscolhido] = useState<string>(pagosSugeridos[0]?.pago.baixaId ?? "");
  const [buscaPago, setBuscaPago] = useState("");
  const pagosLista = useMemo(() => {
    const t = buscaPago.trim().toLowerCase();
    if (t.length < 2) return pagosSugeridos.map((s) => s.pago);
    return pagos
      .filter((p) => p.tipo === tipo && `${p.descricao} ${p.pessoa ?? ""} ${(p.valorCentavos / 100).toFixed(2).replace(".", ",")}`.toLowerCase().includes(t))
      .slice(0, 15);
  }, [buscaPago, pagos, pagosSugeridos, tipo]);
  const pagoOk = pagos.find((p) => p.baixaId === pagoEscolhido)?.valorCentavos === Math.abs(linha.valorCentavos);
  const [modo, setModo] = useState<Modo>(pagosSugeridos.length ? "pago" : sugeridos.length ? "conciliar" : triagem.situacao==="revisar"&&outrasContas.length ? "transferir" : "criar");
  const [confirmouCriacao, setConfirmouCriacao] = useState(false);
  const [escolhidos, setEscolhidos] = useState<Set<string>>(new Set(sugeridos[0]?.exato ? [sugeridos[0].lancamento.id] : []));
  const [busca, setBusca] = useState("");

  const doMesmoTipo = useMemo(() => abertos.filter((a) => a.tipo === tipo), [abertos, tipo]);
  const encontrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    if (t.length < 2) return [];
    return doMesmoTipo
      .filter((a) => `${a.descricao} ${a.pessoa ?? ""} ${(a.saldoCentavos / 100).toFixed(2).replace(".", ",")}`.toLowerCase().includes(t))
      .slice(0, 12);
  }, [busca, doMesmoTipo]);
  const lista = [...sugeridos.map((s) => s.lancamento), ...encontrados.filter((e) => !sugeridos.some((s) => s.lancamento.id === e.id))];
  const soma = [...escolhidos].reduce((s, id) => s + (abertos.find((a) => a.id === id)?.saldoCentavos ?? 0), 0);
  const fecha = soma === Math.abs(linha.valorCentavos);

  const abas: { valor: Modo; rotulo: string }[] = [
    { valor: "pago", rotulo: "Já pago no Vitral" },
    { valor: "conciliar", rotulo: "Ligar a lançamento" },
    { valor: "criar", rotulo: "Criar lançamento" },
    ...(outrasContas.length ? [{ valor: "transferir" as Modo, rotulo: "Transferência entre contas" }] : []),
    { valor: "ignorar", rotulo: "Deixar de fora" },
  ];

  return (
    <div className="space-y-4">
      <div role="tablist" className="flex gap-2 overflow-x-auto pb-1">
        {abas.map((a) => (
          <button
            key={a.valor}
            type="button"
            role="tab"
            aria-selected={modo === a.valor}
            onClick={() => setModo(a.valor)}
            className={`min-h-11 shrink-0 rounded-lg px-3.5 text-sm font-medium ${modo === a.valor ? "bg-ink text-surface" : "text-ink-muted hover:bg-surface"}`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      {modo === "pago" && (
        <form action={async (fd) => { await ligarBaixaExistente(fd); aoConcluir(); }} className="space-y-3">
          <input type="hidden" name="linha_id" value={linha.id} />
          <input type="hidden" name="baixa_id" value={pagoEscolhido} />
          <p className="text-xs text-ink-muted">Pagamentos e recebimentos que já foram lançados e baixados no Vitral, mas ainda não estão ligados ao banco. Ligar não cria nada novo.</p>
          <input
            value={buscaPago}
            onChange={(e) => setBuscaPago(e.target.value)}
            placeholder="Buscar outro pagamento já lançado por nome ou valor"
            className={INPUT_CLASS}
          />
          {pagosLista.length === 0 ? (
            <p className="text-sm text-ink-muted">Nenhum pagamento já lançado com este valor perto desta data. Use as outras opções.</p>
          ) : (
            <ul className="space-y-1.5">
              {pagosLista.map((p) => (
                <li key={p.baixaId}>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border/70 bg-surface px-3 py-2.5">
                    <input type="radio" name="_pago" checked={pagoEscolhido === p.baixaId} onChange={() => setPagoEscolhido(p.baixaId)} className="mt-0.5 size-5 shrink-0" />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block break-words text-ink">{p.descricao}{p.pessoa ? ` · ${p.pessoa}` : ""}</span>
                      <span className="block text-xs text-ink-muted">Baixado em {dataBR(p.data)}{p.valorCentavos !== Math.abs(linha.valorCentavos) && " · valor diferente"}</span>
                    </span>
                    <span className={"num shrink-0 text-sm font-semibold "+(p.tipo==="despesa"?"text-rose-700":"text-emerald-700")}>{brl(p.valorCentavos)}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-end">
            <BotaoEnviar disabled={!pagoOk} className={PRIMARY_BUTTON_CLASS}>Ligar ao banco</BotaoEnviar>
          </div>
        </form>
      )}

      {modo === "conciliar" && (
        <form action={async (fd) => { await conciliarLinha(fd); aoConcluir(); }} className="space-y-3">
          <input type="hidden" name="linha_id" value={linha.id} />
          {[...escolhidos].map((id) => <input key={id} type="hidden" name="lancamento_id" value={id} />)}
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={`Buscar ${tipo === "receita" ? "receita" : "despesa"} em aberto por nome ou valor`}
            className={INPUT_CLASS}
          />
          {lista.length === 0 ? (
            <p className="text-sm text-ink-muted">
              {sugeridos.length || busca.trim().length >= 2 ? "Nada encontrado." : "Nenhum lançamento em aberto combina com esta linha. Busque acima ou crie um lançamento."}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {lista.map((a) => {
                const s = sugeridos.find((x) => x.lancamento.id === a.id);
                return (
                  <li key={a.id}>
                    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border/70 bg-surface px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={escolhidos.has(a.id)}
                        onChange={() => setEscolhidos((e) => { const n = new Set(e); if (n.has(a.id)) n.delete(a.id); else n.add(a.id); return n; })}
                        className="mt-0.5 size-5 shrink-0"
                      />
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block break-words text-ink">{a.descricao}{a.pessoa ? ` · ${a.pessoa}` : ""}</span>
                        <span className="block text-xs text-ink-muted">
                          Vence {dataBR(a.vencimento)}
                          {s?.exato && " · valor igual"}
                          {s?.nome && " · nome parecido"}
                        </span>
                      </span>
                      <span className={"num shrink-0 text-sm font-semibold "+(a.tipo==="despesa"?"text-rose-700":"text-emerald-700")}>{brl(a.saldoCentavos)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={`text-sm ${escolhidos.size && !fecha ? "text-amber-700" : "text-ink-muted"}`}>
              Escolhido: <span className={"num font-semibold "+(tipo==="despesa"?"text-rose-700":"text-emerald-700")}>{brl(soma)}</span> de <span className={"num "+(tipo==="despesa"?"text-rose-700":"text-emerald-700")}>{brl(Math.abs(linha.valorCentavos))}</span>
              {escolhidos.size > 0 && !fecha && " · a soma precisa bater exatamente"}
            </p>
            <BotaoEnviar disabled={!fecha} className={PRIMARY_BUTTON_CLASS}>Conciliar</BotaoEnviar>
          </div>
        </form>
      )}

      {modo === "criar" && (
        <form action={async (fd) => { await criarDaLinha(fd); aoConcluir(); }} className="grid gap-3 lg:grid-cols-[2fr_1fr_1fr_auto] lg:items-end">
          {triagem.situacao!=="sem_correspondencia"&&(
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 lg:col-span-4">
              <strong>Confira antes de criar:</strong> {triagem.motivo}. Isso pode duplicar um lançamento
              já existente ou contabilizar uma transferência como receita/despesa.
            </div>
          )}
          <input type="hidden" name="linha_id" value={linha.id} />
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-muted">Descrição *</span>
            <input name="descricao" required defaultValue={descricaoSugerida(linha.descricao)} className={INPUT_CLASS} />
          </label>
          <div className="min-w-0">
            <label htmlFor={"extrato-empresa-"+linha.id} className="mb-1 block text-xs font-medium text-ink-muted">Empresa *</label>
            <SelecaoPesquisavel id={"extrato-empresa-"+linha.id} name="unidade_id" label="Empresa"
              opcoes={unidades} obrigatorio vazio="Escolha uma empresa" placeholder="Pesquisar empresa..." />
          </div>
          <BuscaOpcaoFinanceira name="categoria_id" label="Categoria"
            options={categorias.filter(c=>c.tipo===tipo)}
            placeholder="Pesquisar categoria..." emptyLabel="Sem categoria" />
          {triagem.situacao!=="sem_correspondencia"&&(
            <label className="flex items-start gap-2 text-xs text-ink-muted lg:col-span-4">
              <input type="checkbox" name="confirmar_criacao" value="sim" checked={confirmouCriacao}
                onChange={e=>setConfirmouCriacao(e.target.checked)} className="mt-0.5 size-4 shrink-0"/>
              Verifiquei o lançamento existente ou a natureza da movimentação e confirmo a criação de um novo.
            </label>
          )}
          <BotaoEnviar disabled={triagem.situacao!=="sem_correspondencia"&&!confirmouCriacao}
            className={PRIMARY_BUTTON_CLASS}>Criar {tipo === "receita" ? "receita" : "despesa"} paga</BotaoEnviar>
        </form>
      )}

      {modo === "transferir" && (
        <form action={async (fd) => { await transferirDaLinha(fd); aoConcluir(); }} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <input type="hidden" name="linha_id" value={linha.id} />
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-muted">
              {linha.valorCentavos < 0 ? "O dinheiro foi para" : "O dinheiro veio de"} *
            </span>
            <select name="outra_conta_id" required defaultValue="" className={INPUT_CLASS}>
              <option value="" disabled>Escolha a conta</option>
              {outrasContas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </label>
          <BotaoEnviar className={PRIMARY_BUTTON_CLASS}>Registrar transferência</BotaoEnviar>
          <p className="text-xs text-ink-muted sm:col-span-2">Ex.: pagamento da fatura do cartão ou aplicação. Não conta como receita nem despesa.</p>
        </form>
      )}

      {modo === "ignorar" && (
        <form action={async (fd) => { await ignorarLinha(fd); aoConcluir(); }} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <input type="hidden" name="linha_id" value={linha.id} />
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-muted">Motivo *</span>
            <input name="nota" required maxLength={500} placeholder="Ex.: repasse de aluguel, controlado no outro sistema" className={INPUT_CLASS} />
          </label>
          <BotaoEnviar className={SECONDARY_BUTTON_CLASS}>Deixar de fora</BotaoEnviar>
        </form>
      )}
    </div>
  );
}
