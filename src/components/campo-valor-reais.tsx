"use client";

import { useEffect, useRef, useState } from "react";
import { moedaParaNumero, formatarDecimalMoedaBR } from "@/lib/moeda";

/** Agrupa os milhares durante a digitação, mantendo até dois centavos opcionais. */
export function mascararValorReais(entrada: string): string {
  const texto=entrada.replace(/[^\d,.]/g, "");
  const virgula=texto.indexOf(",");
  const inteiro=(virgula>=0?texto.slice(0,virgula):texto).replace(/\D/g,"").slice(0,12);
  const decimal=virgula>=0?texto.slice(virgula+1).replace(/\D/g,"").slice(0,2):"";
  const milhar=inteiro?Number(inteiro).toLocaleString("pt-BR",{maximumFractionDigits:0}):"";
  return virgula>=0 ? (milhar||"0")+","+decimal : milhar;
}

type Props={
  valor:number|null;
  onValorChange:(valor:number|null)=>void;
  className?:string;
  placeholder?:string;
  ariaLabel?:string;
};

/** Entrada em reais sem reinterpretar 500000 como R$ 5.000,00. */
export function CampoValorReais({valor,onValorChange,className="",placeholder="0,00",ariaLabel}:Props) {
  const [texto,setTexto]=useState(()=>valor===null?"":formatarDecimalMoedaBR(valor));
  const enviado=useRef<number|null>(valor);
  useEffect(()=>{
    if(valor!==enviado.current){
      setTexto(valor===null?"":formatarDecimalMoedaBR(valor));
      enviado.current=valor;
    }
  },[valor]);
  return <div className="flex min-w-0 items-center gap-2">
    <span className="shrink-0 text-sm text-ink-muted" aria-hidden="true">R$</span>
    <input
      type="text" inputMode="decimal" autoComplete="off"
      aria-label={ariaLabel}
      value={texto} placeholder={placeholder}
      className={`${className} min-w-0 flex-1 tabular-nums`}
      onChange={e=>{
        const novo=mascararValorReais(e.target.value);
        setTexto(novo);
        const numero=novo?moedaParaNumero(novo):null;
        enviado.current=numero;
        onValorChange(numero);
      }}
      onBlur={()=>setTexto(t=>t?formatarDecimalMoedaBR(t):"")}
    />
  </div>;
}
