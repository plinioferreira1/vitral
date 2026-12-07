"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { possiveisDuplicidades } from "@/lib/negociacoes/regras";

type Aberta = {
  id: string;
  situacao: "em_andamento" | "convertida" | "perdida";
  cliente_nome: string;
  imovel_endereco: string;
  codigo_san: string;
};

/**
 * Enquanto a pessoa digita cliente, imóvel e código SAN, avisa se já existe
 * negociação EM ANDAMENTO que parece a mesma oportunidade. Só informa (com
 * link para a existente); não bloqueia o cadastro nem apaga o que foi digitado.
 */
export function AvisoDuplicidade({
  formId,
  atualId,
  abertas,
}: {
  formId: string;
  atualId?: string;
  abertas: Aberta[];
}) {
  const [achadas, setAchadas] = useState<Aberta[]>([]);
  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (!form) return;
    const ler = (nome: string) =>
      (form.elements.namedItem(nome) as HTMLInputElement | null)?.value ?? "";
    const conferir = () =>
      setAchadas(
        possiveisDuplicidades(abertas, {
          id: atualId,
          cliente_nome: ler("cliente_nome"),
          imovel_endereco: ler("imovel_endereco"),
          codigo_san: ler("codigo_san"),
        }).slice(0, 3),
      );
    conferir();
    form.addEventListener("input", conferir);
    return () => form.removeEventListener("input", conferir);
  }, [formId, atualId, abertas]);

  if (!achadas.length) return null;
  return (
    <div
      role="status"
      className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
    >
      <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        <p className="font-semibold">
          Já existe negociação em andamento com este cliente, imóvel ou código SAN.
        </p>
        <p>
          Confira antes de salvar para não duplicar o acompanhamento:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {achadas.map((n) => (
            <li key={n.id} className="break-words">
              <Link
                href={`/vendas/negociacoes/${n.id}`}
                target="_blank"
                className="font-medium underline"
              >
                {n.cliente_nome} — {n.imovel_endereco}
                {n.codigo_san ? ` (SAN ${n.codigo_san})` : ""}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
