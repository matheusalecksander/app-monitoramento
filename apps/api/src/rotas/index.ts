import type { FastifyInstance } from 'fastify';
import type { Servicos } from '../servicos/index.js';
import { rotasAgenda } from './agenda.js';
import { rotasParlamentares } from './parlamentares.js';
import { rotasProposicoes } from './proposicoes.js';
import { rotasVotacoes } from './votacoes.js';

export function registrarRotas(app: FastifyInstance, servicos: Servicos, agora: () => Date): void {
  rotasParlamentares(app, servicos, agora);
  rotasVotacoes(app, servicos, agora);
  rotasAgenda(app, servicos, agora);
  rotasProposicoes(app, servicos, agora);
}
