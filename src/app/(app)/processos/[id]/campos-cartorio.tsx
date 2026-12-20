"use client";

import { useState } from "react";
import { INPUT_CLASS } from "@/components/ui/styles";
import { LIMITE_PROTOCOLO_ACESSO, OFICIOS_REGISTRO_DF } from "@/lib/processos/registro";

export function CamposCartorio({ cartorio, acessoConfigurado }: { cartorio: string | null; acessoConfigurado: boolean }) {
  const [oficio, setOficio] = useState(cartorio ?? "");
  return (
    <>
      <label className="block min-w-0 text-xs text-ink-muted">
        Cartório competente
        <select className={INPUT_CLASS} name="cartorio_registro" value={oficio} onChange={(e) => setOficio(e.currentTarget.value)}>
          <option value="">Não informado</option>
          {OFICIOS_REGISTRO_DF.map((n) => <option value={n} key={n}>{n}º Ofício de Registro de Imóveis do DF</option>)}
        </select>
      </label>
      {oficio === "2" && (
        <label className="block min-w-0 text-xs text-ink-muted">
          Protocolo de acesso
          <input type="password" name="protocolo_acesso_registro"
            maxLength={LIMITE_PROTOCOLO_ACESSO} autoComplete="off" className={INPUT_CLASS} />
          <span className="block">Código ou senha de consulta fornecido pelo 2º Ofício. {acessoConfigurado && "Acesso já salvo; deixe em branco para mantê-lo."}</span>
        </label>
      )}
    </>
  );
}
