"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
const bucket="locacao-operacao-anexos";
const Tipos=["application/pdf","image/jpeg","image/png","image/webp","video/mp4","video/webm","video/quicktime"];
export function AnexosOperacao({prefixo,arquivos,editar}:{prefixo:string;arquivos:string[];editar:boolean}){
 const [lista,setLista]=useState(arquivos),[mensagem,setMensagem]=useState(""),[ocupado,setOcupado]=useState(false);
 async function enviar(arquivo:File){
  if(!Tipos.includes(arquivo.type)||arquivo.size>25*1024*1024||arquivo.size===0){setMensagem("Escolha PDF, JPG, PNG, WebP ou vídeo MP4, WebM ou MOV de até 25 MB.");return;}
  setOcupado(true);setMensagem("");
  try{
   const nome=crypto.randomUUID()+"-"+arquivo.name.normalize("NFD").replace(/[^a-zA-Z0-9_.-]/g,"_").slice(-120);
   const {error}=await createClient().storage.from(bucket).upload(prefixo+"/"+nome,arquivo,{upsert:false,contentType:arquivo.type});
   if(error){setMensagem("Não foi possível anexar o arquivo.");return;}
   setLista(v=>[...v,nome]);setMensagem("Arquivo anexado.");
  }catch{setMensagem("Falha no envio. Tente novamente.");}finally{setOcupado(false);}
 }
 async function baixar(nome:string){
  setMensagem("");
  try{const {data,error}=await createClient().storage.from(bucket).download(prefixo+"/"+nome);
   if(error||!data){setMensagem("Não foi possível abrir o arquivo.");return;}
   const url=URL.createObjectURL(data),a=document.createElement("a");a.href=url;a.download=nome.slice(37);a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch{setMensagem("Falha ao baixar.");}
 }
 return <div className="space-y-3"><div className="space-y-1">{lista.length?lista.map(nome=><button type="button" key={nome} onClick={()=>baixar(nome)} className="block min-h-11 break-all text-left text-sm font-medium text-brand hover:underline">{nome.slice(37)}</button>):<p className="text-sm text-ink-muted">Nenhum anexo.</p>}</div>
 {editar&&<label className="block text-sm font-medium text-ink">Adicionar foto, vídeo ou PDF<input type="file" accept={Tipos.join(",")} disabled={ocupado} className="mt-1 block w-full text-sm" onChange={event=>{const f=event.target.files?.[0];event.target.value="";if(f)void enviar(f);}}/></label>}
 {ocupado&&<p role="status" className="text-xs text-ink-muted">Enviando…</p>}{mensagem&&<p role="status" className="text-xs text-ink-muted">{mensagem}</p>}</div>;
}
