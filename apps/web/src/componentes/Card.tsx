import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export const classeCard = 'rounded-md bg-surface p-5';

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Elemento HTML (padrão: `article`). */
  como?: ElementType;
  children: ReactNode;
}

/** Cartão básico (fundo de superfície, raio md). */
export function Card({ como: Tag = 'article', className = '', children, ...resto }: CardProps) {
  return (
    <Tag className={`${classeCard} ${className}`} {...resto}>
      {children}
    </Tag>
  );
}

/** Lista aberta de linhas (`LinhaLink` ou itens de lista) separadas por um fio. */
export const classePainel = 'divide-y divide-border';

/** Linha clicável dentro de uma lista: a área toda é um link. */
export function LinhaLink({ className = '', children, ...resto }: LinkProps) {
  return (
    <Link
      className={`-mx-3 block rounded-sm px-3 py-5 hover:bg-primary-soft ${className}`}
      {...resto}
    >
      {children}
    </Link>
  );
}

/** Cartão inteiro clicável: a área toda é um link, com foco visível. */
export function CardLink({ className = '', children, ...resto }: LinkProps) {
  return (
    <Link className={`block ${classeCard} hover:bg-primary-soft ${className}`} {...resto}>
      {children}
    </Link>
  );
}
