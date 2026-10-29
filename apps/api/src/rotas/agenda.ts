import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Servicos } from '../servicos/index.js';
import { hoje, resolverPeriodo } from '../servicos/periodo.js';
import { casaOpcionalQuery, periodoQuery, validar } from './comum.js';

const agendaQuery = z.object({ ...casaOpcionalQuery, ...periodoQuery });

export function rotasAgenda(app: FastifyInstance, servicos: Servicos, agora: () => Date): void {
  app.get('/api/agenda', async (req) => {
    const { casa, inicio, fim } = validar(agendaQuery, req.query);
    const periodo = resolverPeriodo(
      { inicio, fim },
      { padraoDias: 7, direcao: 'futuro', hoje: hoje(agora()) },
    );
    return servicos.agenda.listar({ casa, periodo });
  });
}
