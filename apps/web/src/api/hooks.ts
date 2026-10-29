/** Hooks TanStack Query, um por recurso do BFF. Use `data.avisos` nas listas (falha parcial). */
import { useQuery } from '@tanstack/react-query';
import { apiGet } from './cliente';
import type {
  Casa,
  Evento,
  FiltroAgenda,
  FiltroParlamentares,
  FiltroPeriodo,
  FiltroProposicoes,
  FiltroVotacoes,
  ListaComAvisos,
  Parlamentar,
  PresencaParlamentar,
  Proposicao,
  ProposicaoResumo,
  Votacao,
  VotacaoDetalhada,
  VotosParlamentar,
} from './tipos';

export interface OpcoesHook {
  /** false adia a consulta (ex.: busca sem texto). */
  habilitado?: boolean;
}

export const chaves = {
  parlamentares: (f: FiltroParlamentares) => ['parlamentares', f] as const,
  parlamentar: (casa: Casa, id: string) => ['parlamentar', casa, id] as const,
  presenca: (casa: Casa, id: string, p: FiltroPeriodo) => ['presenca', casa, id, p] as const,
  votosParlamentar: (casa: Casa, id: string, p: FiltroPeriodo) =>
    ['votos-parlamentar', casa, id, p] as const,
  votacoes: (f: FiltroVotacoes) => ['votacoes', f] as const,
  votacao: (casa: Casa, id: string) => ['votacao', casa, id] as const,
  agenda: (f: FiltroAgenda) => ['agenda', f] as const,
  proposicoes: (f: FiltroProposicoes) => ['proposicoes', f] as const,
  proposicao: (casa: Casa, id: string) => ['proposicao', casa, id] as const,
};

const rec = (casa: Casa, id: string) => `${casa}/${encodeURIComponent(id)}`;

export function useParlamentares(filtro: FiltroParlamentares, { habilitado = true } = {}) {
  return useQuery({
    queryKey: chaves.parlamentares(filtro),
    queryFn: ({ signal }) =>
      apiGet<ListaComAvisos<Parlamentar>>('/api/parlamentares', { ...filtro }, signal),
    enabled: habilitado,
  });
}

export function useParlamentar(casa: Casa, id: string) {
  return useQuery({
    queryKey: chaves.parlamentar(casa, id),
    queryFn: ({ signal }) =>
      apiGet<Parlamentar>(`/api/parlamentares/${rec(casa, id)}`, undefined, signal),
  });
}

export function usePresenca(casa: Casa, id: string, periodo: FiltroPeriodo = {}) {
  return useQuery({
    queryKey: chaves.presenca(casa, id, periodo),
    queryFn: ({ signal }) =>
      apiGet<PresencaParlamentar>(
        `/api/parlamentares/${rec(casa, id)}/presenca`,
        { ...periodo },
        signal,
      ),
  });
}

export function useVotosDoParlamentar(
  casa: Casa,
  id: string,
  periodo: FiltroPeriodo = {},
  { habilitado = true }: OpcoesHook = {},
) {
  return useQuery({
    queryKey: chaves.votosParlamentar(casa, id, periodo),
    queryFn: ({ signal }) =>
      apiGet<VotosParlamentar>(`/api/parlamentares/${rec(casa, id)}/votos`, { ...periodo }, signal),
    enabled: habilitado,
  });
}

export function useVotacoes(filtro: FiltroVotacoes = {}) {
  return useQuery({
    queryKey: chaves.votacoes(filtro),
    queryFn: ({ signal }) =>
      apiGet<ListaComAvisos<Votacao>>('/api/votacoes', { ...filtro }, signal),
  });
}

export function useVotacao(casa: Casa, id: string) {
  return useQuery({
    queryKey: chaves.votacao(casa, id),
    queryFn: ({ signal }) =>
      apiGet<VotacaoDetalhada>(`/api/votacoes/${rec(casa, id)}`, undefined, signal),
  });
}

export function useAgenda(filtro: FiltroAgenda = {}) {
  return useQuery({
    queryKey: chaves.agenda(filtro),
    queryFn: ({ signal }) => apiGet<ListaComAvisos<Evento>>('/api/agenda', { ...filtro }, signal),
  });
}

export function useProposicoes(filtro: FiltroProposicoes = {}) {
  return useQuery({
    queryKey: chaves.proposicoes(filtro),
    queryFn: ({ signal }) =>
      apiGet<ListaComAvisos<ProposicaoResumo>>('/api/proposicoes', { ...filtro }, signal),
  });
}

export function useProposicao(casa: Casa, id: string) {
  return useQuery({
    queryKey: chaves.proposicao(casa, id),
    queryFn: ({ signal }) =>
      apiGet<Proposicao>(`/api/proposicoes/${rec(casa, id)}`, undefined, signal),
  });
}
