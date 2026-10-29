import type { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'primario' | 'secundario';
  carregando?: boolean;
}

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-4 text-corpo font-semibold disabled:cursor-not-allowed disabled:opacity-60';
const variantes = {
  primario: 'bg-primary text-on-primary hover:bg-primary/90',
  secundario: 'border border-border-forte bg-surface text-text hover:bg-primary-soft',
};

/** Botão primário (azul) ou secundário (contorno). `carregando` desabilita e troca o estado para leitores de tela. */
export function Botao({
  variante = 'primario',
  carregando = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...resto
}: Props) {
  return (
    <button
      type={type}
      aria-busy={carregando || undefined}
      disabled={disabled || carregando}
      className={`${base} ${variantes[variante]} ${className}`}
      {...resto}
    >
      {children}
    </button>
  );
}
