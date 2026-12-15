import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET_PROPRIETARIOS, nomeObjetoConta, validarContas } from "@/lib/ficha-proprietario/campos";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) return NextResponse.json({ erro: "CRON_SECRET não configurado" }, { status: 503 });
  if (req.headers.get("authorization") !== "Bearer " + segredo) return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  const admin = createAdminClient();
  // Sessões de envio vencem em duas horas. Depois de 48h, elimina apenas
  // as reservas que nunca foram concluídas e seus objetos temporários.
  const limite = new Date(Date.now() - 48*60*60*1000).toISOString();
  const { data, error } = await admin.from("fichas_cadastrais_proprietarios")
    .select("id,tenant_id,documentos").eq("status","rascunho").lt("criado_em",limite).limit(50);
  if (error) return NextResponse.json({ erro: "Não foi possível listar reservas" }, { status: 502 });
  let removidas=0, falhas=0;
  for (const r of data ?? []) {
    const docs=validarContas(r.documentos);
    if (!docs) { falhas++; continue; }
    if (docs.length) {
      const { error: erroArquivos } = await admin.storage.from(BUCKET_PROPRIETARIOS)
        .remove(docs.map(d=>r.tenant_id+"/"+r.id+"/"+nomeObjetoConta(d)));
      if (erroArquivos) { falhas++; continue; }
    }
    const { error: erroReserva } = await admin.from("fichas_cadastrais_proprietarios").delete().eq("id",r.id).eq("status","rascunho").lt("criado_em",limite);
    if (erroReserva) falhas++; else removidas++;
  }
  return NextResponse.json({ ok: falhas === 0, removidas, falhas });
}
