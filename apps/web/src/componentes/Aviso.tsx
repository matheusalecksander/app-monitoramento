import type { ReactNode } from 'react';
import { IconeAlerta, IconeInfo } from './Icones';

interface Props {
  /** `alerta` (laranja) para limitações importantes; `info` (azul) para explicações. */
  tipo?: 'alerta' | 'info';
  titulo?: string;
  children: ReactNode;
}

/** Aviso informativo ou de alerta (votação simbólica, secreta, método do Senado). */
export function Aviso({ tipo = 'alerta', titulo, children }: Props) {
  const alerta = tipo === 'alerta';
  const Icone = alerta ? IconeAlerta : IconeInfo;
  return (
    <div
      role="note"
      className={`flex gap-3 rounded-sm p-4 text-apoio ${
        alerta ? 'bg-aviso-bg text-aviso-fg' : 'bg-primary-soft text-text'
      }`}
    >
      <Icone tamanho={20} className="mt-0.5 shrink-0" />
      <div>
        {titulo && <p className="font-semibold">{titulo}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
