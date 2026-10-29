import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Servicos } from '../servicos/index.js';
import { hoje, resolverPeriodo } from '../servicos/periodo.js';
import {
  LIMITE_MAXIMO_PROPOSICOES,
  LIMITE_PADRAO_PROPOSICOES,
  TIPOS_PADRAO_PROPOSICOES,
} from '../servicos/proposicoes.js';
import {
  casaOpcionalQuery,
  ou404,
  paramsRecurso,
  periodoQuery,
  termoQuery,
  validar,
} from './comum.js';

const tiposQuery = z
  .string({ error: 'O parâmetro "tipo" deve ser uma lista de siglas separadas por vírgula.' })
  .transform((v) =>
    v
      .split(',')
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean),
  )
  .refine((l) => l.length > 0 && l.length <= 10 && l.every((t) => /^[A-Z]{2,8}$/.test(t)), {
    error: 'O parâmetro "tipo" deve ter siglas como PL, PEC, PLP ou MPV, separadas por vírgula.',
  });

const listaQuery = z.object({
  ...casaOpcionalQuery,
  ...periodoQuery,
  tipo: tiposQuery.optional(),
  q: termoQuery.optional(),
  limite: z.coerce
    .number({ error: 'O parâmetro "limite" deve ser um número inteiro.' })
    .int({ error: 'O parâmetro "limite" deve ser um número inteiro.' })
    .min(1, { error: 'O parâmetro "limite" deve ser pelo menos 1.' })
    .max(LIMITE_MAXIMO_PROPOSICOES, {
      error: `O parâmetro "limite" pode ser no máximo ${LIMITE_MAXIMO_PROPOSICOES}.`,
    })
    .optional(),
});

export function rotasProposicoes(
  app: FastifyInstance,
  servicos: Servicos,
  agora: () => Date,
): void {
  app.get('/api/proposicoes', async (req) => {
    const { casa, inicio, fim, tipo, q, limite } = validar(listaQuery, req.query);
    const periodo = resolverPeriodo(
      { inicio, fim },
      { padraoDias: 30, direcao: 'passado', hoje: hoje(agora()) },
    );
    return servicos.proposicoes.listar({
      casa,
      periodo,
      tipos: tipo ?? [...TIPOS_PADRAO_PROPOSICOES],
      q,
      limite: limite ?? LIMITE_PADRAO_PROPOSICOES,
    });
  });

  app.get('/api/proposicoes/:casa/:id', async (req) => {
    const { casa, id } = validar(paramsRecurso, req.params);
    return ou404(servicos.proposicoes.obter(casa, id), 'uma proposição', casa, id);
  });
}
