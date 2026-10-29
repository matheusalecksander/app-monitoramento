import { calcularPlacar } from '../clients/camara/normalizadores.js';
import type { Casa, OrientacaoVoto, Votacao, Voto } from '../dominio/tipos.js';
import { ErroFonte } from '../http/erros.js';
import { aviso, consultarCasas, type Aviso, type ResultadoLista } from './casas.js';
import type { OpcoesServicos } from './clientes.js';
import { mapearComLimite } from './concorrencia.js';
import type { Periodo } from './periodo.js';
import { idPlenarioCamara } from './plenario-camara.js';

const CONCORRENCIA = 5;

export type TipoVotacao = 'nominal' | 'simbolica' | 'secreta';

export const MENSAGEM_SIMBOLICA =
  'Votação simbólica: não há registro de como cada parlamentar votou.';
export const MENSAGEM_SECRETA =
  'Votação secreta: o Senado informa quantos senadores votaram, mas não como cada um votou.';

export interface VotacaoDetalhada extends Votacao {
  tipoVotacao: TipoVotacao;
  /** Texto para exibir quando a votação não é nominal; nulo nas nominais. */
  mensagem: string | null;
  votos: Voto[];
  orientacoes: OrientacaoVoto[];
}

const maisRecenteDepois = (a: Votacao, b: Votacao) =>
  (b.data ?? '').localeCompare(a.data ?? '') || b.id.localeCompare(a.id);

export function criarServicoVotacoes(opcoes: OpcoesServicos) {
  const { camara, senado } = opcoes.clientes;
  const plenario = idPlenarioCamara(camara);

  /**
   * A lista da Câmara não traz placar nem diz se a votação é nominal: consultamos os votos de
   * cada uma das primeiras `limite` (cache de histórico; no máximo 5 simultâneas por fonte).
   */
  async function votacoesCamara(
    periodo: Periodo,
    limite: number,
  ): Promise<ResultadoLista<Votacao>> {
    const idOrgao = await plenario();
    const lista = await camara.listarVotacoes({
      dataInicio: periodo.inicio,
      dataFim: periodo.fim,
      idOrgao,
    });
    const recentes = [...lista].sort(maisRecenteDepois).slice(0, limite);
    const avisos: Aviso[] = [];
    const itens = await mapearComLimite(recentes, CONCORRENCIA, async (v) => {
      try {
        const votos = await camara.listarVotos(v.id);
        return { ...v, nominal: votos.length > 0, placar: calcularPlacar(votos) };
      } catch (erro) {
        if (!(erro instanceof ErroFonte)) throw erro;
        avisos.push(
          aviso(
            'camara',
            `Não foi possível confirmar o placar da votação ${v.id}; ela aparece sem o resultado dos votos.`,
          ),
        );
        return v;
      }
    });
    return { itens, avisos };
  }

  async function listar(f: {
    casa?: Casa;
    periodo: Periodo;
    limite: number;
  }): Promise<ResultadoLista<Votacao>> {
    const { resultados, avisos } = await consultarCasas(
      f.casa,
      {
        camara: () => votacoesCamara(f.periodo, f.limite),
        senado: async () => ({
          itens: (await senado.listarVotacoes(f.periodo.inicio, f.periodo.fim)).slice(0, f.limite),
          avisos: [] as Aviso[],
        }),
      },
      opcoes.aoFalhar,
    );
    const partes = [resultados.camara, resultados.senado].filter((r) => r !== undefined);
    const itens = partes
      .flatMap((r) => r.itens)
      .sort(maisRecenteDepois)
      .slice(0, f.limite);
    return { itens, avisos: [...avisos, ...partes.flatMap((r) => r.avisos)] };
  }

  async function detalheCamara(id: string): Promise<VotacaoDetalhada> {
    const [votacao, votos, orientacoes] = await Promise.all([
      camara.obterVotacao(id),
      camara.listarVotos(id),
      camara.listarOrientacoes(id).catch((erro: unknown) => {
        if (erro instanceof ErroFonte && erro.codigo === 'FONTE_NAO_ENCONTRADO') return [];
        throw erro;
      }),
    ]);
    const nominal = votos.length > 0;
    return {
      ...votacao,
      nominal,
      placar: calcularPlacar(votos),
      tipoVotacao: nominal ? 'nominal' : 'simbolica',
      mensagem: nominal ? null : MENSAGEM_SIMBOLICA,
      votos,
      orientacoes,
    };
  }

  async function detalheSenado(id: string): Promise<VotacaoDetalhada | null> {
    const r = await senado.obterVotacao(id);
    if (!r) return null;
    // O serviço `/votacao` só devolve votações nominais e secretas.
    const nominal = r.votacao.nominal;
    return {
      ...r.votacao,
      tipoVotacao: nominal ? 'nominal' : 'secreta',
      mensagem: nominal ? null : MENSAGEM_SECRETA,
      votos: r.votos,
      orientacoes: [],
    };
  }

  const obter = (casa: Casa, id: string): Promise<VotacaoDetalhada | null> =>
    casa === 'camara' ? detalheCamara(id) : detalheSenado(id);

  return { listar, obter };
}

export type ServicoVotacoes = ReturnType<typeof criarServicoVotacoes>;
