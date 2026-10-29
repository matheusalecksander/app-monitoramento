import type { ReactNode } from 'react';
import { IconeInfo } from './Icones';

interface Props {
  titulo: string;
  /** Explicação do que aconteceu e o que a pessoa pode fazer. */
  children?: ReactNode;
}

/** Nada para mostrar: explica o motivo em vez de deixar a área em branco. */
export function EstadoVazio({ titulo, children }: Props) {
  return (
    <div className="rounded-md border border-dashed border-border-forte bg-surface p-6 text-center">
      <IconeInfo tamanho={28} className="mx-auto text-text-muted" />
      <p className="mt-2 text-titulo-card">{titulo}</p>
      {children && <div className="mt-1 text-apoio text-text-muted">{children}</div>}
    </div>
  );
}
