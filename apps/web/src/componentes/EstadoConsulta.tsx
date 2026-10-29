import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { ErroPagina } from './ErroPagina';
import { SkeletonLista } from './Skeleton';

interface Props<T> {
  consulta: UseQueryResult<T>;
  /** Chamado só com dados carregados. */
  children: (dados: T) => ReactNode;
  /** Quantos cartões de skeleton mostrar enquanto carrega. */
  esqueleto?: number;
  titulosErro?: string;
}

/**
 * Cuida dos três estados de uma consulta: carregando (skeleton), erro ("Tentar de novo" com a
 * mensagem amigável da API) e sucesso (render prop). O estado vazio é de quem renderiza os dados.
 */
export function EstadoConsulta<T>({ consulta, children, esqueleto = 3, titulosErro }: Props<T>) {
  if (consulta.isPending) return <SkeletonLista quantidade={esqueleto} />;
  if (consulta.isError) {
    return (
      <ErroPagina
        erro={consulta.error}
        titulo={titulosErro}
        aoTentarDeNovo={() => void consulta.refetch()}
        ultimaAtualizacao={consulta.dataUpdatedAt}
      />
    );
  }
  return <>{children(consulta.data)}</>;
}
