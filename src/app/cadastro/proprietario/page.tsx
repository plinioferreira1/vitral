import Image from "next/image";
import { LockKeyhole } from "lucide-react";
import { FormularioProprietario } from "./formulario";

export const metadata = { title: "Ficha cadastral do proprietário | SACRA Netimóveis", robots: { index: false, follow: false } };

export default function CadastroProprietarioPage() {
  return <main className="min-h-screen bg-[#f7f5f2] px-4 py-6 sm:py-10">
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 text-center">
        <Image src="/brand/sacra-logo-vertical-bordo.png" alt="Sacra Netimóveis" width={240} height={120} priority className="mx-auto h-20 w-auto object-contain sm:h-24" />
        <h1 className="mt-3 text-2xl font-bold text-[#731515]">Ficha cadastral do proprietário</h1>
        <p className="mt-2 text-sm text-stone-600">Captação para administração de locação</p>
      </header>
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600">
        <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <p>Seus dados, inclusive informações bancárias e contas, serão recebidos de forma privada pela equipe responsável pela administração de locação.</p>
      </div>
      <FormularioProprietario />
      <footer className="mt-8 text-center text-xs text-stone-500">SACRA Netimóveis · Brasília/DF</footer>
    </div>
  </main>;
}
