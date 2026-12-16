import type { MetadataRoute } from "next";

/**
 * App instalável (tela inicial do celular). No iOS, notificações web exigem
 * adicionar à tela inicial. Este arquivo, o service worker e a página
 * "sem conexão" ficam fora do login em `src/proxy.ts`: o navegador busca o
 * manifesto sem cookies, e um desvio para /login fazia a instalação virar
 * um simples atalho.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "VITRAL · Gestão Inteligente",
    short_name: "VITRAL",
    description: "Gestão de processos e prazos da Sacra",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8f7f4",
    theme_color: "#731515",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
