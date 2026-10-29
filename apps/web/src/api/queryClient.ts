import { QueryClient } from '@tanstack/react-query';
import { ErroDaApi } from './cliente';

/** Não repete erro definitivo (400, 404); repete uma vez falhas de rede e de fonte. */
export function criarQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: (tentativas, erro) =>
          !(erro instanceof ErroDaApi && erro.definitivo) && tentativas < 1,
      },
    },
  });
}
