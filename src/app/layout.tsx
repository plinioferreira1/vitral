import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Vitral | Sacra Netimóveis",
  description: "Gestão de processos e prazos da imobiliária",
  // iPhone: abre em tela cheia quando adicionado à Tela de Início.
  appleWebApp: { capable: true, title: "VITRAL", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#731515",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-ink">{children}</body>
    </html>
  );
}
