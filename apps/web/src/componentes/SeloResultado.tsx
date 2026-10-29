import type { ResultadoVotacao } from '@/api';
import { IconeCirculoCheck, IconeCirculoInterrogacao, IconeCirculoX } from './Icones';

const config = {
  aprovada: {
    texto: 'Aprovada',
    classe: 'bg-aprovada-bg text-aprovada-fg',
    Icone: IconeCirculoCheck,
  },
  rejeitada: {
    texto: 'Rejeitada',
    classe: 'bg-rejeitada-bg text-rejeitada-fg',
    Icone: IconeCirculoX,
  },
  indefinido: {
    texto: 'Resultado no detalhe',
    classe: 'bg-neutro-bg text-neutro-fg',
    Icone: IconeCirculoInterrogacao,
  },
} as const;

/** Resultado da votação: Aprovada, Rejeitada ou "Resultado no detalhe" (quando a fonte não informa). */
export function SeloResultado({ resultado }: { resultado: ResultadoVotacao }) {
  const { texto, classe, Icone } = config[resultado] ?? config.indefinido;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-legenda ${classe}`}
    >
      <Icone tamanho={14} />
      {texto}
    </span>
  );
}
