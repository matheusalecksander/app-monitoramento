import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Servicos } from '../servicos/index.js';
import { hoje, resolverPeriodo } from '../servicos/periodo.js';
import { casaOpcionalQuery, ou404, paramsVotacao, periodoQuery, validar } from './comum.js';

export const LIMITE_PADRAO_VOTACOES = 20;
export const LIMITE_MAXIMO_VOTACOES = 50;

const listaQuery = z.object({
  ...casaOpcionalQuery,
  ...periodoQuery,
  limite: z.coerce
    .number({ error: 'O parâmetro "limite" deve ser um número inteiro.' })
    .int({ error: 'O parâmetro "limite" deve ser um número inteiro.' })
    .min(1, { error: 'O parâmetro "limite" deve ser pelo menos 1.' })
    .max(LIMITE_MAXIMO_VOTACOES, {
      error: `O parâmetro "limite" pode ser no máximo ${LIMITE_MAXIMO_VOTACOES}.`,
    })
    .optional(),
});

export function rotasVotacoes(app: FastifyInstance, servicos: Servicos, agora: () => Date): void {
  app.get('/api/votacoes', async (req) => {
    const { casa, inicio, fim, limite } = validar(listaQuery, req.query);
    const periodo = resolverPeriodo(
      { inicio, fim },
      { padraoDias: 7, direcao: 'passado', hoje: hoje(agora()) },
    );
    return servicos.votacoes.listar({
      casa,
      periodo,
      limite: limite ?? LIMITE_PADRAO_VOTACOES,
    });
  });

  app.get('/api/votacoes/:casa/:id', async (req) => {
    const { casa, id } = validar(paramsVotacao, req.params);
    return ou404(servicos.votacoes.obter(casa, id), 'uma votação', casa, id);
  });
}
