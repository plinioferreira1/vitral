/**
 * Comunicados por e-mail para inquilinos e proprietários (Locação).
 * Funções puras: montagem da lista de destinatários, campos personalizados,
 * conferência de anexos e corpo do e-mail. O envio fica em `comunicados-envio.ts`.
 */

export type Papel = "inquilino" | "proprietario";
export const ROTULO_PAPEL: Record<Papel, string> = { inquilino: "Inquilino", proprietario: "Proprietário" };

export type PublicoComunicado = "inquilinos" | "proprietarios" | "todos";
export const PUBLICOS: { valor: PublicoComunicado; rotulo: string }[] = [
  { valor: "inquilinos", rotulo: "Inquilinos" },
  { valor: "proprietarios", rotulo: "Proprietários" },
  { valor: "todos", rotulo: "Inquilinos e proprietários" },
];

export type PessoaContrato = { cliente_id: string; nome: string; email: string | null };

/** Contrato ativo como vem do banco, já com as pessoas ligadas. */
export type ContratoComunicado = {
  id: string;
  numero: string | null;
  endereco: string;
  condominio: string;
  locador: PessoaContrato | null;
  locatarios: PessoaContrato[]; // titular + adicionais
};

export type ContratoResumo = { id: string; numero: string | null; endereco: string; condominio: string };

/** Uma pessoa a receber o comunicado (um e-mail por pessoa, mesmo com vários contratos). */
export type Destinatario = {
  chave: string; // e-mail normalizado
  cliente_id: string;
  nome: string;
  email: string;
  papeis: Papel[];
  contratos: ContratoResumo[];
};

export type SemEmail = { cliente_id: string; nome: string; papel: Papel; contrato: ContratoResumo };

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;

export function normalizarEmail(email: string | null | undefined): string | null {
  const e = String(email ?? "").trim().toLowerCase();
  return EMAIL.test(e) ? e : null;
}

/**
 * Cadastros com mais de uma pessoa guardam os e-mails juntos ("a@x.com / b@y.com").
 * Devolve todos os válidos, sem repetir, juntos por ", " — é a chave do destinatário
 * e vira a lista "Para" do mesmo e-mail (as pessoas do mesmo cadastro).
 */
export function normalizarEmails(campo: string | null | undefined): string | null {
  const lista = [...new Set(String(campo ?? "").split(/[\/,;\s]+/).map(normalizarEmail).filter((e): e is string => !!e))].sort();
  return lista.length ? lista.join(", ") : null;
}

export function separarEmails(chave: string): string[] {
  return chave.split(", ").filter(Boolean);
}

/**
 * Lista de destinatários a partir dos contratos ativos. Junta a mesma pessoa
 * (mesmo e-mail) em uma linha só, com todos os contratos dela, e separa quem
 * não tem e-mail válido para a equipe saber quem ficou de fora.
 */
export function montarDestinatarios(contratos: ContratoComunicado[]): { destinatarios: Destinatario[]; semEmail: SemEmail[] } {
  const porEmail = new Map<string, Destinatario>();
  const semEmail: SemEmail[] = [];
  const vistosSemEmail = new Set<string>();

  const incluir = (p: PessoaContrato | null, papel: Papel, c: ContratoComunicado) => {
    if (!p || !p.cliente_id) return;
    const resumo: ContratoResumo = { id: c.id, numero: c.numero, endereco: c.endereco, condominio: c.condominio };
    const email = normalizarEmails(p.email);
    if (!email) {
      const k = `${p.cliente_id}|${papel}|${c.id}`;
      if (!vistosSemEmail.has(k)) {
        vistosSemEmail.add(k);
        semEmail.push({ cliente_id: p.cliente_id, nome: p.nome.trim(), papel, contrato: resumo });
      }
      return;
    }
    const atual = porEmail.get(email);
    if (!atual) {
      porEmail.set(email, { chave: email, cliente_id: p.cliente_id, nome: p.nome.trim(), email, papeis: [papel], contratos: [resumo] });
      return;
    }
    if (!atual.papeis.includes(papel)) atual.papeis.push(papel);
    if (!atual.contratos.some((x) => x.id === c.id)) atual.contratos.push(resumo);
  };

  for (const c of contratos) {
    incluir(c.locador, "proprietario", c);
    for (const l of c.locatarios) incluir(l, "inquilino", c);
  }
  const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");
  return { destinatarios: [...porEmail.values()].sort(porNome), semEmail: semEmail.sort(porNome) };
}

export function semAcento(t: string): string {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Filtro da tela: público, condomínio e busca livre (nome, e-mail, endereço, contrato). */
export function filtrarDestinatarios(lista: Destinatario[], f: { publico: PublicoComunicado; condominio?: string; busca?: string }): Destinatario[] {
  const termos = semAcento(f.busca ?? "").split(/\s+/).filter(Boolean);
  return lista.filter((d) => {
    if (f.publico === "inquilinos" && !d.papeis.includes("inquilino")) return false;
    if (f.publico === "proprietarios" && !d.papeis.includes("proprietario")) return false;
    if (f.condominio && !d.contratos.some((c) => c.condominio === f.condominio)) return false;
    if (!termos.length) return true;
    const texto = semAcento([d.nome, d.email, ...d.contratos.flatMap((c) => [c.endereco, c.numero ?? "", c.condominio])].join(" "));
    return termos.every((t) => texto.includes(t));
  });
}

export function lerPublico(v: unknown): PublicoComunicado {
  return PUBLICOS.some((p) => p.valor === v) ? (v as PublicoComunicado) : "todos";
}

// ---------------------------------------------------------------
// campos personalizados
// ---------------------------------------------------------------

export const CAMPOS = [
  { campo: "{nome}", descricao: "nome completo" },
  { campo: "{primeiro_nome}", descricao: "só o primeiro nome" },
  { campo: "{endereco}", descricao: "endereço do imóvel" },
  { campo: "{contrato}", descricao: "número do contrato" },
] as const;

export function primeiroNome(nome: string): string {
  const p = nome.trim().split(/\s+/)[0] ?? "";
  return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : "";
}

function juntar(itens: string[]): string {
  const v = [...new Set(itens.filter(Boolean))];
  if (v.length <= 1) return v[0] ?? "";
  return `${v.slice(0, -1).join(", ")} e ${v[v.length - 1]}`;
}

/** Troca os campos pelos dados da pessoa. Quem tem vários contratos recebe todos, separados por vírgula e "e". */
export function aplicarCampos(texto: string, d: Pick<Destinatario, "nome" | "contratos">): string {
  const valores: Record<string, string> = {
    nome: d.nome.trim(),
    primeiro_nome: primeiroNome(d.nome),
    endereco: juntar(d.contratos.map((c) => c.endereco)),
    contrato: juntar(d.contratos.map((c) => c.numero ?? "")),
  };
  return texto.replace(/\{(\w+)\}/g, (todo, chave: string) => (chave in valores ? valores[chave] : todo));
}

/** Campos escritos errado (ex.: {Nome}, {endereço}) — melhor avisar do que mandar a chave crua para o cliente. */
export function camposDesconhecidos(texto: string): string[] {
  const validos = new Set(CAMPOS.map((c) => c.campo));
  return [...new Set([...texto.matchAll(/\{[^{}\s]{1,30}\}/g)].map((m) => m[0]).filter((c) => !validos.has(c as (typeof CAMPOS)[number]["campo"])))];
}

export const LIMITE_ASSUNTO = 150;
export const LIMITE_MENSAGEM = 10_000;
export const LIMITE_DESTINATARIOS = 500;

/** Conferência antes de criar o envio. Devolve a mensagem de erro ou null. */
export function erroComunicado(c: { assunto: string; mensagem: string; quantidade: number }): string | null {
  if (!c.assunto.trim()) return "Escreva o assunto do e-mail.";
  if (c.assunto.length > LIMITE_ASSUNTO) return `O assunto pode ter até ${LIMITE_ASSUNTO} caracteres.`;
  const corpo = corpoMensagem(c.mensagem);
  if (!textoSimplesComunicado(c.mensagem).trim()) return "Escreva a mensagem.";
  if (corpo.length > LIMITE_MENSAGEM) return "A mensagem está longa demais.";
  const errados = camposDesconhecidos(`${c.assunto} ${c.mensagem}`);
  if (errados.length) return `Campo não reconhecido: ${errados.join(", ")}. Use ${CAMPOS.map((x) => x.campo).join(", ")}.`;
  if (c.quantidade < 1) return "Marque pelo menos uma pessoa.";
  if (c.quantidade > LIMITE_DESTINATARIOS) return `Envie para no máximo ${LIMITE_DESTINATARIOS} pessoas de uma vez.`;
  return null;
}

// ---------------------------------------------------------------
// anexos
// ---------------------------------------------------------------

export const BUCKET_COMUNICADOS = "locacao-comunicados";
export const MAX_ANEXOS = 5;
export const MAX_TOTAL_ANEXOS = 10 * 1024 * 1024;

const FORMATOS: Record<string, { mime: string; assinatura: number[] | null }> = {
  pdf: { mime: "application/pdf", assinatura: [0x25, 0x50, 0x44, 0x46] },
  jpg: { mime: "image/jpeg", assinatura: [0xff, 0xd8, 0xff] },
  jpeg: { mime: "image/jpeg", assinatura: [0xff, 0xd8, 0xff] },
  png: { mime: "image/png", assinatura: [0x89, 0x50, 0x4e, 0x47] },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", assinatura: [0x50, 0x4b, 0x03, 0x04] },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", assinatura: [0x50, 0x4b, 0x03, 0x04] },
};
export const ACEITA_ANEXOS = ".pdf,.jpg,.jpeg,.png,.docx,.xlsx";

export function formatoAnexo(nome: string): { extensao: string; mime: string } | null {
  const ext = nome.toLowerCase().split(".").pop() ?? "";
  const f = FORMATOS[ext];
  return f ? { extensao: ext === "jpeg" ? "jpg" : ext, mime: f.mime } : null;
}

/** Os primeiros bytes têm de bater com a extensão (não aceita arquivo renomeado). */
export function anexoConfere(bytes: Uint8Array, nome: string): boolean {
  const f = FORMATOS[nome.toLowerCase().split(".").pop() ?? ""];
  if (!f?.assinatura) return false;
  return f.assinatura.every((b, i) => bytes[i] === b);
}

export function erroAnexos(arquivos: { name: string; size: number }[]): string | null {
  if (arquivos.length > MAX_ANEXOS) return `Anexe no máximo ${MAX_ANEXOS} arquivos.`;
  for (const a of arquivos) if (!formatoAnexo(a.name)) return `"${a.name}": envie PDF, JPG, PNG, Word (.docx) ou Excel (.xlsx).`;
  if (arquivos.some((a) => a.size <= 0)) return "Há um arquivo vazio.";
  if (arquivos.reduce((s, a) => s + a.size, 0) > MAX_TOTAL_ANEXOS) return "Os anexos somados passam de 10 MB.";
  return null;
}

export function nomeAnexoSeguro(nome: string): string {
  const limpo = nome.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim().slice(0, 120);
  return limpo || "anexo";
}

export function caminhoAnexo(tenantId: string, lote: string, extensao: string, id: string): string {
  return `${tenantId}/${lote}/${id}.${extensao}`;
}

export function caminhoAnexoValido(caminho: string, tenantId: string, lote: string): boolean {
  const esc = (s: string) => s.replace(/[-]/g, "\\-");
  return new RegExp(`^${esc(tenantId)}/${esc(lote)}/[0-9a-f-]{36}\\.(pdf|jpg|png|docx|xlsx)$`).test(caminho);
}

// ---------------------------------------------------------------
// corpo do e-mail
// ---------------------------------------------------------------

function escapar(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** O prefixo versiona só os novos comunicados; fila e histórico legados mantêm o texto original. */
const FORMATO_V1 = "[vitral:mensagem-formatada:v1]\n";
export function mensagemFormatada(texto: string): string {
  return FORMATO_V1 + texto;
}
function corpoMensagem(texto: string): string {
  return texto.startsWith(FORMATO_V1) ? texto.slice(FORMATO_V1.length) : texto;
}

const INLINE = /(\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|__([^_\n]+)__)/g;
function linksSeguros(texto: string): string {
  // Só HTTP(S); nunca interpreta HTML, atributos, imagens ou esquemas de script.
  const regex = /https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g;
  let cursor = 0, html = "";
  for (const m of texto.matchAll(regex)) {
    const ini = m.index!;
    html += escapar(texto.slice(cursor, ini));
    const url = escapar(m[0]);
    html += '<a href="' + url + '" style="color:#731515;">' + url + '</a>';
    cursor = ini + m[0].length;
  }
  return html + escapar(texto.slice(cursor));
}
function formatarLinha(linha: string): string {
  let html = "", cursor = 0;
  for (const m of linha.matchAll(INLINE)) {
    const ini = m.index!;
    html += linksSeguros(linha.slice(cursor, ini));
    const tag = m[2] ? "strong" : m[3] ? "em" : "u";
    html += "<"+tag+">"+linksSeguros(m[2] ?? m[3] ?? m[4] ?? "")+"</"+tag+">";
    cursor = ini + m[0].length;
  }
  return html + linksSeguros(linha.slice(cursor));
}
type Bloco = { tipo: "p" | "h3" | "ul" | "ol"; linhas: string[] };
function blocosFormatados(texto: string): Bloco[] {
  const blocos: Bloco[] = [];
  let atual: Bloco | null = null;
  for (const linha of texto.replace(/\r\n?/g,"\n").split("\n")) {
    if (!linha.trim()) { atual = null; continue; }
    const titulo = /^#{1,3}\s+(.+)$/.exec(linha);
    const lista = /^\s*[-•]\s+(.+)$/.exec(linha);
    const numerada = /^\s*\d+\.\s+(.+)$/.exec(linha);
    const tipo = titulo ? "h3" : lista ? "ul" : numerada ? "ol" : "p";
    const conteudo = titulo?.[1] ?? lista?.[1] ?? numerada?.[1] ?? linha;
    if (!atual || atual.tipo !== tipo || tipo === "h3") {
      atual = { tipo, linhas: [] };
      blocos.push(atual);
    }
    atual.linhas.push(conteudo);
  }
  return blocos;
}
export function textoSimplesComunicado(texto: string): string {
  if (!texto.startsWith(FORMATO_V1)) return texto;
  return blocosFormatados(corpoMensagem(texto)).map(b=>b.linhas.map((l,i)=>{
    const limpo = l.replace(INLINE, (_t, _g, negrito, italico, sublinhado)=>negrito ?? italico ?? sublinhado);
    return b.tipo==="ul" ? "• "+limpo : b.tipo==="ol" ? (i+1)+". "+limpo : limpo;
  }).join("\n")).join("\n\n");
}
function htmlFormatado(texto: string): string {
  return blocosFormatados(texto).map(({tipo,linhas})=>{
    if (tipo === "ul" || tipo === "ol") return "<"+tipo+' style="margin:0 0 14px;padding-left:24px;list-style-type:'+(tipo === "ul" ? "disc" : "decimal")+';">'+linhas.map(l=>"<li style=\"margin:0 0 4px;\">"+formatarLinha(l)+"</li>").join("")+"</"+tipo+">";
    if (tipo === "h3") return '<h3 style="margin:0 0 10px;color:#731515;font-size:17px;font-weight:bold;">'+formatarLinha(linhas[0])+"</h3>";
    return '<p style="margin:0 0 14px;">'+linhas.map(formatarLinha).join("<br/>")+"</p>";
  }).join("");
}

/** Mensagem em HTML: parágrafos separados por linha em branco, quebras simples mantidas e links clicáveis. */
export function mensagemHtml(texto: string): string {
  if (texto.startsWith(FORMATO_V1)) return htmlFormatado(corpoMensagem(texto));
  return texto
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n{2,}/)
    .map((p) =>
      `<p style="margin:0 0 14px;">${escapar(p)
        .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" style="color:#731515;">$1</a>')
        .replace(/\n/g, "<br/>")}</p>`
    )
    .join("");
}
