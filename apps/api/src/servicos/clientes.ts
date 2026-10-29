import type { ClienteCamara } from '../clients/camara/index.js';
import type { ClienteSenado } from '../clients/senado/index.js';

/** Só o que o BFF usa de cada cliente; os testes fornecem versões simuladas. */
export type ClienteCamaraBff = Pick<
  ClienteCamara,
  | 'listarDeputados'
  | 'obterDeputado'
  | 'listarEventosDoDeputado'
  | 'listarEventos'
  | 'obterPautaDoEvento'
  | 'listarVotacoes'
  | 'obterVotacao'
  | 'listarVotos'
  | 'listarOrientacoes'
  | 'listarProposicoes'
  | 'obterProposicao'
  | 'listarOrgaos'
>;

export type ClienteSenadoBff = Pick<
  ClienteSenado,
  | 'listarSenadores'
  | 'obterSenador'
  | 'obterPresenca'
  | 'listarVotacoes'
  | 'obterVotacao'
  | 'listarVotacoesDoSenador'
  | 'listarAgenda'
  | 'buscarProposicoes'
  | 'obterProposicao'
>;

export interface Clientes {
  camara: ClienteCamaraBff;
  senado: ClienteSenadoBff;
}

export interface OpcoesServicos {
  clientes: Clientes;
  /** Relógio injetável (testes). */
  agora?: () => Date;
  /** Registra falhas de uma Casa que viraram `avisos`. */
  aoFalhar?: (casa: 'camara' | 'senado', erro: unknown) => void;
}
