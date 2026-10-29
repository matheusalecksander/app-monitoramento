import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Servicos } from '../servicos/index.js';
import { hoje, resolverPeriodo } from '../servicos/periodo.js';
import { MAX_DIAS_VOTOS_CAMARA } from '../servicos/parlamentares.js';
import {
  casaOpcionalQuery,
  nomeQuery,
  ou404,
  paramsRecurso,
  partidoQuery,
  periodoQuery,
  ufQuery,
  validar,
} from './comum.js';

const listaQuery = z.object({
  ...casaOpcionalQuery,
  nome: nomeQuery.optional(),
  uf: ufQuery.optional(),
  partido: partidoQuery.optional(),
});

const periodoSchema = z.object(periodoQuery);

export function rotasParlamentares(
  app: FastifyInstance,
  servicos: Servicos,
  agora: () => Date,
): void {
  const { parlamentares } = servicos;

  app.get('/api/parlamentares', async (req) => {
    return parlamentares.listar(validar(listaQuery, req.query));
  });

  app.get('/api/parlamentares/:casa/:id', async (req) => {
    const { casa, id } = validar(paramsRecurso, req.params);
    return ou404(parlamentares.obter(casa, id), 'um parlamentar', casa, id);
  });

  app.get('/api/parlamentares/:casa/:id/presenca', async (req) => {
    const { casa, id } = validar(paramsRecurso, req.params);
    const periodo = resolverPeriodo(validar(periodoSchema, req.query), {
      padraoDias: 30,
      direcao: 'passado',
      hoje: hoje(agora()),
    });
    return ou404(parlamentares.presenca(casa, id, periodo), 'um parlamentar', casa, id);
  });

  app.get('/api/parlamentares/:casa/:id/votos', async (req) => {
    const { casa, id } = validar(paramsRecurso, req.params);
    const periodo = resolverPeriodo(validar(periodoSchema, req.query), {
      padraoDias: 30,
      direcao: 'passado',
      hoje: hoje(agora()),
      maxDias: casa === 'camara' ? MAX_DIAS_VOTOS_CAMARA : undefined,
    });
    return ou404(parlamentares.votos(casa, id, periodo), 'um parlamentar', casa, id);
  });
}
