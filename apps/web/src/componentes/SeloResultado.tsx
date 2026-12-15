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

interface Props {
  resultado: ResultadoVotacao;
  /** Só texto e ícone, em letra de destaque: para abrir a linha de uma lista. */
  destaque?: boolean;
}

/** Resultado da votação: Aprovada, Rejeitada ou "Resultado no detalhe" (quando a fonte não informa). */
export function SeloResultado({ resultado, destaque = false }: Props) {
  const { texto, classe, Icone } = config[resultado] ?? config.indefinido;
  if (destaque) {
    const cor = { aprovada: 'text-aprovada-fg', rejeitada: 'text-rejeitada-fg' };
    return (
      <span
        className={`inline-flex items-center gap-2 ${
          resultado === 'indefinido'
            ? 'text-apoio font-semibold text-text-muted'
            : `numero text-corpo ${cor[resultado]}`
        }`}
      >
        <Icone tamanho={18} />
        {texto}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-legenda ${classe}`}
    >
      <Icone tamanho={14} />
      {texto}
    </span>
  );
}
