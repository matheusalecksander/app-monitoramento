import type { Casa } from '../dominio/tipos.js';
import { ErroFonte } from '../http/erros.js';

export const NOME_CASA: Record<Casa, string> = {
  camara: 'Câmara dos Deputados',
  senado: 'Senado Federal',
};

/** Aviso de que uma das Casas não respondeu (consulta às duas Casas com falha parcial). */
export interface Aviso {
  casa: Casa;
  fonte: string;
  mensagem: string;
}

export interface ResultadoLista<T> {
  itens: T[];
  avisos: Aviso[];
}

export interface ResultadoPorCasa<T> {
  resultados: Partial<Record<Casa, T>>;
  avisos: Aviso[];
}

export function aviso(casa: Casa, mensagem: string): Aviso {
  return { casa, fonte: NOME_CASA[casa], mensagem };
}

/**
 * Consulta a Casa pedida ou, sem `casa`, as duas ao mesmo tempo.
 * - Com `casa`: qualquer falha sobe (vira 502).
 * - Sem `casa`: se só uma falhar, devolve a outra com um aviso; se as duas falharem, lança ErroFonte.
 */
export async function consultarCasas<T>(
  casa: Casa | undefined,
  consultas: Record<Casa, () => Promise<T>>,
  aoFalhar?: (casa: Casa, erro: unknown) => void,
): Promise<ResultadoPorCasa<T>> {
  if (casa) return { resultados: { [casa]: await consultas[casa]() }, avisos: [] };

  const casas: Casa[] = ['camara', 'senado'];
  const respostas = await Promise.allSettled(casas.map((c) => consultas[c]()));
  const resultados: Partial<Record<Casa, T>> = {};
  const avisos: Aviso[] = [];
  const erros: unknown[] = [];
  respostas.forEach((r, i) => {
    const c = casas[i] as Casa;
    if (r.status === 'fulfilled') {
      resultados[c] = r.value;
      return;
    }
    erros.push(r.reason);
    aoFalhar?.(c, r.reason);
    avisos.push(
      aviso(
        c,
        `Não foi possível consultar ${NOME_CASA[c]} agora. Os dados abaixo vêm só da outra Casa.`,
      ),
    );
  });
  if (erros.length === casas.length) {
    throw new ErroFonte('FONTE_INDISPONIVEL', `${NOME_CASA.camara} e ${NOME_CASA.senado}`, {
      mensagem:
        'Não foi possível consultar a Câmara dos Deputados nem o Senado Federal agora. Tente novamente em instantes.',
      causa: erros,
    });
  }
  return { resultados, avisos };
}
