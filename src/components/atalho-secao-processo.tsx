"use client";

// Abre a seção existente quando o atalho aponta para um cartão recolhível.
export function AtalhoSecaoProcesso({ secaoId, atual = false, className, children }: {
  secaoId: string;
  atual?: boolean;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <a href={`#${secaoId}`} aria-current={atual ? "step" : undefined} className={className}
      onClick={(evento) => {
        if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey || evento.button !== 0) return;
        const alvo = document.getElementById(secaoId);
        if (alvo instanceof HTMLDetailsElement) alvo.open = true;
      }}>
      {children}
    </a>
  );
}
