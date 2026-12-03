/**
 * Tipos das respostas do BFF.
 *
 * Os tipos de domínio (Parlamentar, Votacao, Evento...) vêm direto de
 * `apps/api/src/dominio/tipos.ts` por `import type` (alias `@dominio`): são só tipos, somem no build
 * e não puxam código do servidor, então não há cópia para ficar desatualizada. O que é específico das
 * respostas HTTP (envelopes, avisos, detalhe) fica aqui, espelhando `docs/api.md` e `apps/api/src/servicos`.
 */
import type { Casa, Evento, OrientacaoVoto, Votacao, Voto } from '@dominio';

export type {
  AutorProposicao,
  Casa,
  Evento,
  ItemPauta,
  OrientacaoVoto,
  Parlamentar,
  Placar,
  Proposicao,
  ProposicaoResumo,
  ResultadoVotacao,
  Tramitacao,
  Votacao,
  Voto,
} from '@dominio';

export type FiltroCasa = 'ambos' | Casa;

/** Aviso de falha parcial: uma das Casas não respondeu. */
export interface Aviso {
  casa: Casa;
  fonte: string;
  mensagem: string;
}

/** Envelope das listas: `avisos` está sempre presente (`[]` quando está tudo certo). */
export interface ListaComAvisos<T> {
  itens: T[];
  avisos: Aviso[];
}

export interface Periodo {
  inicio: string;
  fim: string;
}

export type TipoVotacao = 'nominal' | 'simbolica' | 'secreta';

export interface VotacaoDetalhada extends Votacao {
  tipoVotacao: TipoVotacao;
  /** Aviso a exibir quando a votação não é nominal; nulo nas nominais. */
  mensagem: string | null;
  votos: Voto[];
  /** Vazio no Senado (não publica orientação de partido): omitir a seção. */
  orientacoes: OrientacaoVoto[];
}

export type SituacaoNaSessao = 'presente' | 'ausente' | 'ausenteJustificada' | 'afastado';

export interface PresencaParlamentar {
  casa: Casa;
  periodo: Periodo;
  sessoesNoPeriodo: number;
  presencas: number;
  ausencias: number;
  /** 0 a 100 com uma casa decimal; null sem sessões no período. */
  percentual: number | null;
  /** Sessões em que o parlamentar esteve presente. */
  eventos: Evento[];
  /** Texto "Como calculamos". */
  metodologia: string;
  /** Extras do Senado. */
  ausenciasJustificadas?: number;
  sessoesComAfastamento?: number;
  sessoes?: { codigoSessao: string; data: string; situacao: SituacaoNaSessao }[];
}

export interface VotoNaVotacao {
  votacao: Votacao;
  voto: Voto;
}

export interface VotosParlamentar extends ListaComAvisos<VotoNaVotacao> {
  casa: Casa;
  periodo: Periodo;
  votacoesNoPeriodo: number;
}

/** Corpo de erro do BFF. */
export interface CorpoErroApi {
  erro: { codigo: string; mensagem: string; fonte: string };
}

export interface FiltroParlamentares {
  casa?: Casa;
  nome?: string;
  uf?: string;
  partido?: string;
}
export interface FiltroPeriodo {
  inicio?: string;
  fim?: string;
}
export interface FiltroVotacoes extends FiltroPeriodo {
  casa?: Casa;
  limite?: number;
}
export interface FiltroAgenda extends FiltroPeriodo {
  casa?: Casa;
}
export interface FiltroProposicoes extends FiltroPeriodo {
  casa?: Casa;
  /** Siglas separadas por vírgula (PL,PEC). */
  tipo?: string;
  q?: string;
  limite?: number;
}
