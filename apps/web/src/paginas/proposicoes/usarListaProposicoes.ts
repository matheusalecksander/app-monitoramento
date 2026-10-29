import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  apiGet,
  chaves,
  type FiltroProposicoes,
  type ListaComAvisos,
  type ProposicaoResumo,
} from '@/api';

/**
 * Mesma consulta e mesma chave de `useProposicoes`, mas mantém a lista anterior na tela enquanto o
 * "Carregar mais" busca um limite maior (sem piscar o esqueleto).
 */
export function usarListaProposicoes(filtro: FiltroProposicoes) {
  return useQuery({
    queryKey: chaves.proposicoes(filtro),
    queryFn: ({ signal }) =>
      apiGet<ListaComAvisos<ProposicaoResumo>>('/api/proposicoes', { ...filtro }, signal),
    placeholderData: keepPreviousData,
  });
}
