import { obterFichaProprietario } from "@/lib/ficha-proprietario/acesso";
import { gerarPdfProprietario } from "@/lib/ficha-proprietario/pdf";
import { validarContas, type DadosProprietario } from "@/lib/ficha-proprietario/campos";

export async function GET(_req: Request, { params }: { params: Promise<{id:string}> }) {
  const { id } = await params;
  const { autorizado, ficha } = await obterFichaProprietario(id);
  if (!autorizado || !ficha) return new Response("Ficha indisponível", { status: autorizado ? 404 : 403 });
  if (!ficha.assinatura_imagem || !ficha.declaracao || !ficha.recebido_em) return new Response("Ficha incompleta", { status: 409 });
  try {
    const bytes = await gerarPdfProprietario({ dados: ficha.dados as DadosProprietario, documentos: validarContas(ficha.documentos) ?? [], assinatura: ficha.assinatura_imagem, declaracao: ficha.declaracao, recebidoEm: ficha.recebido_em });
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="ficha-proprietario-' + id + '.pdf"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Não foi possível gerar o PDF.", { status: 502 }); }
}
