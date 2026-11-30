import { createClient } from "@/lib/supabase/server";
function csv(v:unknown):string {
  const texto=String(v??"");
  const seguro=/^[=+@-]/.test(texto)? "'" + texto : texto;
  return '"'+seguro.replace(/"/g,'""')+'"';
}
export async function GET(){
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user) return new Response("Não autorizado",{status:401});
  const {data,error}=await db.from("financeiro_comissoes_pessoais")
    .select("imovel,codigo_san,parcela_numero,parcelas_total,valor_previsto,valor_recebido,data_prevista,data_recebida,observacoes")
    .eq("usuario_id",user.id).order("imovel").order("parcela_numero");
  if(error) return new Response("Falha ao exportar",{status:500});
  const cabecalho=["Imóvel","SAN","Parcela","Total parcelas","Previsto","Recebido","Saldo","Previsão","Recebimento","Observações"];
  const linhas=(data??[]).map(p=>[p.imovel,p.codigo_san,p.parcela_numero,p.parcelas_total,
    Number(p.valor_previsto).toFixed(2).replace(".",","),Number(p.valor_recebido).toFixed(2).replace(".",","),
    (Number(p.valor_previsto)-Number(p.valor_recebido)).toFixed(2).replace(".",","),
    p.data_prevista,p.data_recebida,p.observacoes]);
  const texto="\uFEFF"+[cabecalho,...linhas].map(v=>v.map(csv).join(";")).join("\r\n")+"\r\n";
  return new Response(texto,{headers:{"Content-Type":"text/csv; charset=utf-8",
    "Content-Disposition":'attachment; filename="minhas-comissoes-vitral.csv"',"Cache-Control":"private, no-store"}});
}
