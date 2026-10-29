import { z } from 'zod';
import type { Casa } from '../dominio/tipos.js';
import { ErroFonte } from '../http/erros.js';
import { naoEncontrado, parametroInvalido } from '../http/erro-api.js';
import { NOME_CASA } from '../servicos/casas.js';
import { dataValida } from '../servicos/periodo.js';

const mensagemCasa = 'O parâmetro "casa" deve ser "camara" ou "senado".';

export const casaSchema = z.enum(['camara', 'senado'], { error: mensagemCasa });

const data = (nome: string) =>
  z
    .string({ error: `O parâmetro "${nome}" deve ser uma data no formato AAAA-MM-DD.` })
    .refine(dataValida, {
      error: `O parâmetro "${nome}" deve ser uma data válida no formato AAAA-MM-DD (ex.: 2026-10-29).`,
    });

export const periodoQuery = {
  inicio: data('inicio').optional(),
  fim: data('fim').optional(),
};

export const casaOpcionalQuery = { casa: casaSchema.optional() };

const texto = (nome: string, max = 100) =>
  z
    .string({ error: `O parâmetro "${nome}" deve ser um texto.` })
    .trim()
    .min(1, { error: `O parâmetro "${nome}" não pode ficar vazio.` })
    .max(max, { error: `O parâmetro "${nome}" pode ter no máximo ${max} caracteres.` });

export const nomeQuery = texto('nome');
export const termoQuery = texto('q');
export const ufQuery = z
  .string({ error: 'O parâmetro "uf" deve ser uma sigla de estado.' })
  .trim()
  .regex(/^[A-Za-z]{2}$/, { error: 'O parâmetro "uf" deve ter 2 letras (ex.: MG).' })
  .transform((v) => v.toUpperCase());
export const partidoQuery = z
  .string({ error: 'O parâmetro "partido" deve ser uma sigla.' })
  .trim()
  .regex(/^[\p{L}0-9 ._-]{1,30}$/u, {
    error: 'O parâmetro "partido" deve ser a sigla do partido (ex.: PT).',
  });

/** Id de parlamentar ou proposição: numérico nas duas Casas. */
const idNumerico = z
  .string()
  .regex(/^\d{1,10}$/, { error: 'O parâmetro "id" deve ser um número.' });

export const paramsRecurso = z.object({ casa: casaSchema, id: idNumerico });

/** Votação: na Câmara é um texto como "2265603-43"; no Senado, "codigoSessao-codigoSessaoVotacao". */
export const paramsVotacao = z
  .object({ casa: casaSchema, id: z.string() })
  .superRefine((p, ctx) => {
    const ok = p.casa === 'senado' ? /^\d{1,10}-\d{1,10}$/.test(p.id) : /^[\w-]{1,40}$/.test(p.id);
    if (!ok) {
      ctx.addIssue({
        code: 'custom',
        path: ['id'],
        message:
          p.casa === 'senado'
            ? 'O parâmetro "id" de votação do Senado deve ter o formato 123-45.'
            : 'O parâmetro "id" da votação é inválido.',
      });
    }
  });

/** Valida `dados` com o schema; erro de validação vira 400 `parametro_invalido`. */
export function validar<S extends z.ZodType>(schema: S, dados: unknown): z.output<S> {
  // Parâmetros vazios na query (?nome=) contam como ausentes.
  const limpos =
    dados && typeof dados === 'object'
      ? Object.fromEntries(Object.entries(dados).filter(([, v]) => v !== ''))
      : dados;
  const r = schema.safeParse(limpos);
  if (r.success) return r.data;
  throw parametroInvalido(r.error.issues[0]?.message ?? 'Parâmetros inválidos.');
}

/** Converte "não encontrado" da fonte (ou resultado nulo) em 404 no formato padrão da API. */
export async function ou404<T>(
  consulta: Promise<T | null>,
  recurso: string,
  casa: Casa,
  id: string,
): Promise<T> {
  const onde = casa === 'camara' ? `na ${NOME_CASA[casa]}` : `no ${NOME_CASA[casa]}`;
  const mensagem = `Não encontramos ${recurso} com o código "${id}" ${onde}.`;
  let resultado: T | null;
  try {
    resultado = await consulta;
  } catch (erro) {
    if (erro instanceof ErroFonte && erro.codigo === 'FONTE_NAO_ENCONTRADO') {
      throw naoEncontrado(mensagem);
    }
    throw erro;
  }
  if (resultado === null) throw naoEncontrado(mensagem);
  return resultado;
}
