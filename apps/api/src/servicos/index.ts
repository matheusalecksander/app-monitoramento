import { criarServicoAgenda } from './agenda.js';
import type { OpcoesServicos } from './clientes.js';
import { criarServicoParlamentares } from './parlamentares.js';
import { criarServicoProposicoes } from './proposicoes.js';
import { criarServicoVotacoes } from './votacoes.js';

export function criarServicos(opcoes: OpcoesServicos) {
  return {
    parlamentares: criarServicoParlamentares(opcoes),
    votacoes: criarServicoVotacoes(opcoes),
    agenda: criarServicoAgenda(opcoes),
    proposicoes: criarServicoProposicoes(opcoes),
  };
}

export type Servicos = ReturnType<typeof criarServicos>;

export * from './casas.js';
export * from './clientes.js';
export * from './periodo.js';
