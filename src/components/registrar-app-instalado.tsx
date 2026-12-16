"use client";

import { useEffect } from "react";

/**
 * No app instalado (tela inicial do celular), registra o service worker para
 * mostrar a página "sem conexão" quando faltar internet. No navegador comum
 * nada muda (o registro continua só ao ativar as notificações de demandas).
 * Mesmo arquivo e escopo das notificações: registrar de novo não cria outro.
 */
export function RegistrarAppInstalado() {
  useEffect(() => {
    const instalado =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!instalado || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw-demandas.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}
