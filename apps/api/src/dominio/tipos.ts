/**
 * Tipos de domínio normalizados (PRD seção 5), compartilhados entre os
 * clientes da Câmara e do Senado e as rotas do BFF.
 */

export type Casa = 'camara' | 'senado';

export interface Parlamentar {
  id: string;
  casa: Casa;
  nome: string;
  partido: string | null;
  uf: string | null;
  fotoUrl: string | null;
  email: string | null;
  situacao: string | null;
  urlOficial: string | null;
  /** Campos extras, presentes só no detalhe do parlamentar. */
  detalhes?: ParlamentarDetalhes;
}

export interface ParlamentarDetalhes {
  nomeCivil: string | null;
  dataNascimento: string | null;
  municipioNascimento: string | null;
  ufNascimento: string | null;
  condicaoEleitoral: string | null;
  redesSociais: string[];
  gabinete: {
    sala: string | null;
    predio: string | null;
    telefone: string | null;
    email: string | null;
  } | null;
}

export interface ProposicaoResumo {
  id: string;
  casa: Casa;
  tipo: string;
  numero: number | null;
  ano: number | null;
  identificacao: string;
  ementa: string | null;
}

export interface ItemPauta {
  ordem: number | null;
  topico: string | null;
  proposicao: ProposicaoResumo | null;
  relator: string | null;
  regime: string | null;
  situacao: string | null;
}

export interface Evento {
  id: string;
  casa: Casa;
  inicio: string | null;
  fim: string | null;
  tipo: string | null;
  descricao: string | null;
  local: string | null;
  situacao: string | null;
  pauta: ItemPauta[];
}

export type ResultadoVotacao = 'aprovada' | 'rejeitada' | 'indefinido';

export interface Placar {
  sim: number;
  nao: number;
  abstencao: number;
  outros: number;
}

export interface Votacao {
  id: string;
  casa: Casa;
  data: string | null;
  descricao: string | null;
  resultado: ResultadoVotacao;
  /** false quando não há registro de votos individuais (votação simbólica). */
  nominal: boolean;
  placar: Placar;
  proposicao: ProposicaoResumo | null;
}

export interface Voto {
  parlamentar: Pick<Parlamentar, 'id' | 'casa' | 'nome' | 'partido' | 'uf' | 'fotoUrl'>;
  voto: string;
  votoExplicado: string | null;
}

export interface OrientacaoVoto {
  /** Sigla do partido ou nome do bloco/bancada. */
  partidoOuBloco: string;
  orientacao: string;
}

export interface AutorProposicao {
  nome: string;
  tipo: string | null;
  ordemAssinatura: number | null;
  proponente: boolean;
}

export interface Tramitacao {
  data: string | null;
  sequencia: number | null;
  orgao: string | null;
  descricao: string | null;
  situacao: string | null;
  despacho: string | null;
}

export interface Proposicao {
  id: string;
  casa: Casa;
  tipo: string;
  numero: number | null;
  ano: number | null;
  identificacao: string;
  ementa: string | null;
  ementaDetalhada: string | null;
  dataApresentacao: string | null;
  situacaoAtual: string | null;
  orgaoAtual: string | null;
  autores: AutorProposicao[];
  tramitacao: Tramitacao[];
  urlTextoIntegral: string | null;
  urlOficial: string | null;
  resumo: string | null;
  /** Complementos usados para montar o resumo (PRD seção 6). */
  keywords: string[];
  temas: string[];
}
