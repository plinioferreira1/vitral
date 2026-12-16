// Gera uma imagem (PNG) da linha do tempo de um processo, pra
// mandar pro cliente/corretor por WhatsApp ou e-mail.

export interface EtapaLinhaTempo {
  nome: string;
  status: "concluida" | "pendente" | "em_andamento" | "bloqueada";
}

const estados = {
  concluida: ["Concluída", "#15803d"],
  bloqueada: ["Bloqueada", "#be123c"],
  em_andamento: ["Em andamento", "#0369a1"],
  pendente: ["Pendente", "#736c67"],
} as const;

export function quebrarTexto(texto: string, cabe: (s: string) => boolean) {
  const linhas: string[] = [];
  let linha = "";
  for (const palavra of texto.trim().split(/\s+/)) {
    if (linha && !cabe(linha + " " + palavra)) {
      linhas.push(linha);
      linha = "";
    }
    if (linha) linha += " ";
    for (const letra of palavra) {
      if (linha && !cabe(linha + letra)) {
        linhas.push(linha);
        linha = "";
      }
      linha += letra;
    }
  }
  if (linha) linhas.push(linha);
  return linhas;
}

export async function gerarLinhaDoTempoPNG(opcoes: {
  titulo: string;
  subtitulo: string;
  etapas: EtapaLinhaTempo[];
  nomeArquivo: string;
}) {
  const { etapas } = opcoes;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");
  const logo = new Image();
  logo.src = "/brand/sacra-v08-bordo.png";
  const comLogo = await logo.decode().then(() => true, () => false);
  const fonte = (peso: number, tamanho: number) => peso + " " + tamanho + "px Arial, sans-serif";
  function bloco(texto: string, largura: number, peso: number, tamanho: number) {
    const font = fonte(peso, tamanho);
    ctx!.font = font;
    const linhas = quebrarTexto(texto, s => ctx!.measureText(s).width <= largura);
    const passo = tamanho + 8;
    return {
      altura: linhas.length * passo,
      pintar(x: number, y: number, cor: string) {
        ctx!.font = font;
        ctx!.fillStyle = cor;
        linhas.forEach((linha, i) => ctx!.fillText(linha, x, y + i * passo));
      },
    };
  }
  const titulo = bloco(opcoes.titulo, 624, 700, 26);
  const subtitulo = bloco(opcoes.subtitulo, 624, 400, 18);
  const nomes = etapas.map(e => bloco(e.nome, 398, 600, 18));
  const inicio = 202 + titulo.altura + subtitulo.altura;
  const altura = inicio + nomes.reduce((s, n) => s + n.altura + 36, 0) + 64;
  const escala = Math.min(2, 8192 / altura);
  canvas.width = Math.ceil(720 * escala);
  canvas.height = Math.ceil(altura * escala);
  ctx.scale(escala, escala);
  ctx.textBaseline = "top";
  ctx.fillStyle = "#f7f5f2";
  ctx.fillRect(0, 0, 720, altura);
  ctx.fillStyle = "#fff";
  ctx.fillRect(16, 16, 688, altura - 32);
  ctx.fillStyle = "#731515";
  ctx.fillRect(16, 16, 688, 5);
  ctx.font = fonte(700, 15);
  if (comLogo) ctx.drawImage(logo, 48, 46, 165, 24);
  else ctx.fillText("SACRA NETIMÓVEIS", 48, 50);
  ctx.fillText("LINHA DO TEMPO", 532, 50);
  titulo.pintar(48, 96, "#1c1917");
  subtitulo.pintar(48, 104 + titulo.altura, "#736c67");
  const feitas = etapas.filter(e => e.status === "concluida").length;
  ctx.font = fonte(700, 16);
  ctx.fillStyle = "#731515";
  ctx.fillText(etapas.length ? feitas + " de " + etapas.length + " etapas concluídas" : "Nenhuma etapa cadastrada", 48, inicio - 68);
  ctx.fillStyle = "#e7e5e4";
  ctx.fillRect(48, inicio - 38, 624, 6);
  ctx.fillStyle = "#15803d";
  ctx.fillRect(48, inicio - 38, 624 * feitas / (etapas.length || 1), 6);
  let y = inicio;
  nomes.forEach((nome, i) => {
    const [estado, cor] = estados[etapas[i].status];
    const h = nome.altura + 36;
    const meio = y + h / 2;
    ctx.fillStyle = "#e7e5e4";
    if (i) ctx.fillRect(66, y, 2, h / 2);
    if (i + 1 < etapas.length) ctx.fillRect(66, meio, 2, h / 2);
    ctx.fillRect(104, y + h - 1, 568, 1);
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(67, meio, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = fonte(700, 15);
    ctx.textAlign = "right";
    ctx.fillText(estado, 672, meio - 8);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.fillText(String(i + 1), 67, meio - 8);
    ctx.textAlign = "left";
    nome.pintar(104, y + 18, "#1c1917");
    y += h;
  });
  ctx.fillStyle = "#736c67";
  ctx.font = fonte(400, 13);
  ctx.fillText("Sacra Netimóveis", 48, altura - 46);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  if (link.href === "data:,") throw new Error("Imagem indisponível");
  link.download = opcoes.nomeArquivo + "-" + Date.now() + ".png";
  link.click();
}
