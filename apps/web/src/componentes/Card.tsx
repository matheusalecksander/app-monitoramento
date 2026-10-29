import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export const classeCard = 'rounded-md border border-border bg-surface p-4';

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Elemento HTML (padrão: `article`). */
  como?: ElementType;
  children: ReactNode;
}

/** Cartão básico (fundo branco, borda suave, raio md). */
export function Card({ como: Tag = 'article', className = '', children, ...resto }: CardProps) {
  return (
    <Tag className={`${classeCard} ${className}`} {...resto}>
      {children}
    </Tag>
  );
}

/** Cartão inteiro clicável: a área toda é um link, com foco visível. */
export function CardLink({ className = '', children, ...resto }: LinkProps) {
  return (
    <Link
      className={`block ${classeCard} transition-colors hover:bg-primary-soft ${className}`}
      {...resto}
    >
      {children}
    </Link>
  );
}
