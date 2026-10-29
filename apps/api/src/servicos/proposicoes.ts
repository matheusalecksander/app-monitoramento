import type { Casa, Proposicao, ProposicaoResumo } from '../dominio/tipos.js';
import { consultarCasas, type ResultadoLista } from './casas.js';
import type { OpcoesServicos } from './clientes.js';
import type { Periodo } from './periodo.js';

export const TIPOS_PADRAO_PROPOSICOES = ['PL', 'PEC', 'PLP', 'MPV'] as const;
export const LIMITE_PADRAO_PROPOSICOES = 50;
export const LIMITE_MAXIMO_PROPOSICOES = 200;

/** Intercala as listas das Casas (1º de cada uma, 2º de cada uma...) para nenhuma dominar o topo. */
function intercalar<T>(listas: T[][]): T[] {
  const saida: T[] = [];
  const maior = Math.max(0, ...listas.map((l) => l.length));
  for (let i = 0; i < maior; i++) {
    for (const l of listas) if (i < l.length) saida.push(l[i] as T);
  }
  return saida;
}

export function criarServicoProposicoes(opcoes: OpcoesServicos) {
  const { camara, senado } = opcoes.clientes;

  async function listar(f: {
    casa?: Casa;
    periodo: Periodo;
    tipos: string[];
    q?: string;
    /** Corta a lista depois da ordenação/intercalação. */
    limite?: number;
  }): Promise<ResultadoLista<ProposicaoResumo>> {
    const { resultados, avisos } = await consultarCasas(
      f.casa,
      {
        camara: () =>
          camara.listarProposicoes({
            dataApresentacaoInicio: f.periodo.inicio,
            dataApresentacaoFim: f.periodo.fim,
            siglaTipo: f.tipos.join(','),
            keywords: f.q,
          }),
        senado: () =>
          senado.buscarProposicoes({
            inicio: f.periodo.inicio,
            fim: f.periodo.fim,
            tipo: f.tipos,
            termo: f.q,
          }),
      },
      opcoes.aoFalhar,
    );
    const itens = intercalar([resultados.camara ?? [], resultados.senado ?? []]);
    return { itens: f.limite === undefined ? itens : itens.slice(0, f.limite), avisos };
  }

  const obter = (casa: Casa, id: string): Promise<Proposicao | null> =>
    casa === 'camara' ? camara.obterProposicao(id) : senado.obterProposicao(id);

  return { listar, obter };
}

export type ServicoProposicoes = ReturnType<typeof criarServicoProposicoes>;
