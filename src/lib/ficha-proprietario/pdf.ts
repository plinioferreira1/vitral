import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { APRESENTACAO_LOCACAO, MODALIDADES_LOCACAO, ETAPAS_PROPRIETARIO, TIPOS_CONTA_IMOVEL, TIPOS_DOCUMENTO_PROPRIETARIO, camposVisiveis, type ContaAnexa, type DadosProprietario } from "./campos";

type Entrada = { dados: DadosProprietario; documentos: ContaAnexa[]; assinatura: string; declaracao: string; recebidoEm: string };
const VINHO = rgb(0.45,0.08,0.08), CINZA = rgb(0.38,0.36,0.34), TEXTO = rgb(0.12,0.11,0.1), BORDA = rgb(0.88,0.86,0.83);
const LIMPAR = /[^\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d]/g;

export async function gerarPdfProprietario(entrada: Entrada) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 42, USAVEL = W - 2*M;
  let page = pdf.addPage([W,H]);
  let y = H - M;
  function cabecalho() {
    page.drawRectangle({ x: 0, y: H-7, width: W, height: 7, color: VINHO });
    page.drawText("SACRA NETIMÓVEIS", { x: M, y, size: 14, font: bold, color: VINHO }); y -= 21;
    page.drawText("Ficha cadastral do proprietário", { x:M, y, size:16, font:bold, color:TEXTO }); y -= 16;
    page.drawText("Captação para administração de locação", { x:M, y, size:9, font:regular, color:CINZA }); y -= 24;
  }
  function garantir(altura: number) { if (y - altura < M + 20) { page = pdf.addPage([W,H]); y = H - M; cabecalho(); } }
  function linhas(v: string, fonte: PDFFont, size: number, largura: number) {
    const clean = v.replace(/\s+/g," ").replace(LIMPAR,"").trim();
    const out:string[] = []; let atual="";
    for (const ch of clean) {
      if (fonte.widthOfTextAtSize(atual+ch,size) > largura && atual) {
        const corte = atual.lastIndexOf(" ");
        if (corte > 0) { out.push(atual.slice(0,corte)); atual=atual.slice(corte+1)+ch; }
        else { out.push(atual); atual=ch; }
      } else atual+=ch;
    }
    if (atual) out.push(atual.trim());
    return out;
  }
  function texto(v: string, size=9.5) {
    for (const l of linhas(v,regular,size,USAVEL)) { garantir(15); page.drawText(l,{x:M,y,size,font:regular,color:TEXTO}); y-=size+4; }
    y-=5;
  }
  function titulo(v: string) {
    garantir(52); y-=5; page.drawText(v, { x:M,y,size:11,font:bold,color:VINHO }); y-=7;
    page.drawLine({start:{x:M,y},end:{x:W-M,y},color:BORDA,thickness:0.6}); y-=15;
  }
  function grade(itens: {rotulo:string;valor:string;largo?:boolean}[]) {
    const col=(USAVEL-16)/2;
    const filas: typeof itens[]=[];
    for (const item of itens) { const u=filas.at(-1); if (!item.largo && u && u.length===1 && !u[0].largo) u.push(item); else filas.push([item]); }
    for (const fila of filas) {
      const conteudo=fila.map(i=>linhas(i.valor,regular,9.5,i.largo?USAVEL:col));
      const labels=fila.map(i=>linhas(i.rotulo,bold,8,i.largo?USAVEL:col));
      const hLabel=Math.max(...labels.map(l=>l.length))*10;
      const altura=hLabel+Math.max(1,...conteudo.map(l=>l.length))*13+10;
      garantir(altura);
      fila.forEach((item,i)=>{
        const x=M+i*(col+16);
        labels[i].forEach((l,j)=>page.drawText(l,{x,y:y-j*10,size:8,font:bold,color:CINZA}));
        conteudo[i].forEach((l,j)=>page.drawText(l,{x,y:y-hLabel-j*13,size:9.5,font:regular,color:TEXTO}));
      });
      y-=altura;
    }
  }
  cabecalho();
  for (let i=0;i<ETAPAS_PROPRIETARIO.length;i++) {
    titulo(ETAPAS_PROPRIETARIO[i].titulo);
    grade(camposVisiveis(i,entrada.dados).filter(c=>entrada.dados[c.chave]).map(c=>({rotulo:c.rotulo,valor:entrada.dados[c.chave],largo:c.largo})));
  }
  titulo("Documento com foto");
  for(const t of TIPOS_DOCUMENTO_PROPRIETARIO) {
    const doc=entrada.documentos.find(d=>d.tipo===t.chave);
    texto(t.rotulo+": "+(doc?.nome??"Não anexado"),9);
  }
  titulo("Contas e encargos anexados");
  for(const t of TIPOS_CONTA_IMOVEL) {
    const doc=entrada.documentos.find(d=>d.tipo===t.chave);
    texto(t.rotulo+": "+(doc?.nome??"Não anexada"),9);
  }
  const modalidade=MODALIDADES_LOCACAO.find(m=>m.valor===entrada.dados.modalidade_locacao);
  if(modalidade) {
    titulo("Condições apresentadas na ficha");
    texto("Taxa de locação: "+APRESENTACAO_LOCACAO.taxaLocacao,9);
    texto("Modalidade escolhida — locação "+modalidade.valor.toLowerCase()+": "+modalidade.descricao,9);
  }
  titulo("Declaração e assinatura");
  texto(entrada.declaracao);
  texto("Recebida em "+new Date(entrada.recebidoEm).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"}));
  const img=await pdf.embedPng(entrada.assinatura);
  garantir(110);
  const largura=240, altura=largura*img.height/img.width;
  page.drawImage(img,{ x:M,y:y-altura,width:largura,height:altura }); y-=altura+8;
  page.drawLine({start:{x:M,y},end:{x:M+largura,y},color:BORDA,thickness:0.8}); y-=15;
  texto("Assinatura eletrônica manuscrita na ficha.",8);
  pdf.getPages().forEach((p,i,ps)=>{p.drawText("Documento cadastral · Acesso restrito", {x:M,y:22,size:8,font:regular,color:CINZA});p.drawText((i+1)+" / "+ps.length,{x:W-M-30,y:22,size:8,font:regular,color:CINZA});});
  return pdf.save();
}
