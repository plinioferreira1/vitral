import { obterFichaProprietario } from "@/lib/ficha-proprietario/acesso";
import { BUCKET_PROPRIETARIOS, nomeObjetoConta, validarContas } from "@/lib/ficha-proprietario/campos";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_req: Request, { params }: { params: Promise<{id:string; tipo:string}> }) {
  const { id, tipo } = await params;
  const { autorizado, ficha } = await obterFichaProprietario(id);
  if (!autorizado || !ficha) return new Response("Documento indisponível", { status: autorizado ? 404 : 403 });
  const doc = validarContas(ficha.documentos)?.find(d => d.tipo === tipo);
  if (!doc) return new Response("Documento indisponível", { status: 404 });
  const admin = createAdminClient();
  const caminho = ficha.tenant_id + "/" + ficha.id + "/" + nomeObjetoConta(doc);
  const { data, error } = await admin.storage.from(BUCKET_PROPRIETARIOS).createSignedUrl(caminho, 60, { download: nomeObjetoConta(doc) });
  if (error || !data) return new Response("Não foi possível abrir o documento.", { status: 502 });
  return new Response(null, { status: 303, headers: { Location: data.signedUrl, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}
