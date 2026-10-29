import type { TipoVotacao } from '@/api';

const TEXTO: Record<TipoVotacao, string> = {
  nominal: 'Votação nominal',
  simbolica: 'Votação simbólica',
  secreta: 'Votação secreta',
};

/** Etiqueta de contorno do tipo de votação. */
export function EtiquetaTipoVotacao({ tipo }: { tipo: TipoVotacao }) {
  return (
    <span className="inline-flex items-center rounded-pill border border-border-forte px-2 py-0.5 text-legenda text-text">
      {TEXTO[tipo]}
    </span>
  );
}
