import { calcularPlacar } from '../clients/camara/normalizadores.js';
import type { Casa, Evento, Parlamentar, Votacao, Voto } from '../dominio/tipos.js';
import { ErroFonte } from '../http/erros.js';
import { aviso, consultarCasas, type Aviso, type ResultadoLista } from './casas.js';
import { mapearComLimite } from './concorrencia.js';
import type { OpcoesServicos } from './clientes.js';
import type { Periodo } from './periodo.js';
import { idPlenarioCamara } from './plenario-camara.js';

/** Período máximo (dias) dos votos de um deputado: exige uma consulta por votação do Plenário. */
export const MAX_DIAS_VOTOS_CAMARA = 90;
const CONCORRENCIA = 5;

export const METODOLOGIA_PRESENCA_CAMARA =
  'Contamos as sessões deliberativas do Plenário da Câmara no período (as sessões em que há votações) ' +
  'e verificamos em quantas delas o deputado registrou presença, segundo os registros oficiais de ' +
  'eventos da Câmara. O percentual é o número de presenças dividido pelo total dessas sessões. ' +
  'O cálculo não desconta licenças nem afastamentos: se o deputado assumiu o mandato no meio do período ' +
  'ou ficou licenciado, o percentual pode parecer menor do que a realidade. ' +
  'Ele também não mede o trabalho em comissões, relatorias e nos estados.';

export interface FiltroParlamentares {
  casa?: Casa;
  nome?: string;
  uf?: string;
  partido?: string;
}

export interface PresencaParlamentar {
  casa: Casa;
  periodo: Periodo;
  sessoesNoPeriodo: number;
  presencas: number;
  ausencias: number;
  percentual: number | null;
  eventos: Evento[];
  metodologia: string;
  /** Extras do Senado (justificadas, afastado, detalhe por sessão). */
  [extra: string]: unknown;
}

export interface VotoNaVotacao {
  votacao: Votacao;
  voto: Voto;
}

export interface VotosParlamentar extends ResultadoLista<VotoNaVotacao> {
  casa: Casa;
  periodo: Periodo;
  /** Votações do Plenário no período que foram examinadas. */
  votacoesNoPeriodo: number;
}

const porNome = (a: Parlamentar, b: Parlamentar) => a.nome.localeCompare(b.nome, 'pt-BR');

function semAcento(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

const ehSessaoDeliberativa = (e: Evento) =>
  semAcento(e.tipo ?? '').startsWith('sessao deliberativa') && !/cancelad/i.test(e.situacao ?? '');

export function criarServicoParlamentares(opcoes: OpcoesServicos) {
  const { camara, senado } = opcoes.clientes;
  const plenario = idPlenarioCamara(camara);

  async function listar(f: FiltroParlamentares): Promise<ResultadoLista<Parlamentar>> {
    const { resultados, avisos } = await consultarCasas(
      f.casa,
      {
        camara: () =>
          camara.listarDeputados({ nome: f.nome, siglaUf: f.uf, siglaPartido: f.partido }),
        senado: () => senado.listarSenadores({ nome: f.nome, uf: f.uf, partido: f.partido }),
      },
      opcoes.aoFalhar,
    );
    const itens = [...(resultados.camara ?? []), ...(resultados.senado ?? [])].sort(porNome);
    return { itens, avisos };
  }

  const obter = (casa: Casa, id: string): Promise<Parlamentar> =>
    casa === 'camara' ? camara.obterDeputado(id) : senado.obterSenador(id);

  async function presencaCamara(id: string, periodo: Periodo): Promise<PresencaParlamentar> {
    const idPlen = await plenario();
    const filtro = { dataInicio: periodo.inicio, dataFim: periodo.fim };
    const [, doPlenario, doDeputado] = await Promise.all([
      camara.obterDeputado(id), // garante 404 para deputado inexistente
      camara.listarEventos({ ...filtro, idOrgao: idPlen }),
      camara.listarEventosDoDeputado(id, filtro),
    ]);
    const sessoes = new Set(doPlenario.filter(ehSessaoDeliberativa).map((e) => e.id));
    const presentes = new Map<string, Evento>();
    for (const e of doDeputado) if (sessoes.has(e.id)) presentes.set(e.id, e);
    const eventos = [...presentes.values()].sort((a, b) =>
      (a.inicio ?? '').localeCompare(b.inicio ?? ''),
    );
    const presencas = eventos.length;
    return {
      casa: 'camara',
      periodo,
      sessoesNoPeriodo: sessoes.size,
      presencas,
      ausencias: sessoes.size - presencas,
      percentual: sessoes.size === 0 ? null : Math.round((presencas / sessoes.size) * 1000) / 10,
      eventos,
      metodologia: METODOLOGIA_PRESENCA_CAMARA,
    };
  }

  async function presenca(casa: Casa, id: string, periodo: Periodo): Promise<PresencaParlamentar> {
    if (casa === 'camara') return presencaCamara(id, periodo);
    const [, p] = await Promise.all([
      senado.obterSenador(id), // garante 404 para senador inexistente
      senado.obterPresenca(id, periodo.inicio, periodo.fim),
    ]);
    return { casa: 'senado', periodo, ...p };
  }

  async function votosCamara(id: string, periodo: Periodo): Promise<VotosParlamentar> {
    const idPlen = await plenario();
    const [, votacoes] = await Promise.all([
      camara.obterDeputado(id),
      camara.listarVotacoes({
        dataInicio: periodo.inicio,
        dataFim: periodo.fim,
        idOrgao: idPlen,
      }),
    ]);
    const avisos: Aviso[] = [];
    const itens: VotoNaVotacao[] = [];
    // Não há endpoint por deputado: uma consulta por votação (cache de 24 h, 5 simultâneas).
    const resultados = await mapearComLimite(votacoes, CONCORRENCIA, async (v) => {
      try {
        return { v, votos: await camara.listarVotos(v.id) };
      } catch (erro) {
        if (!(erro instanceof ErroFonte)) throw erro;
        return { v, votos: null };
      }
    });
    let falhas = 0;
    for (const { v, votos } of resultados) {
      if (votos === null) {
        falhas++;
        continue;
      }
      const meu = votos.find((x) => x.parlamentar.id === id);
      if (meu) {
        itens.push({
          votacao: { ...v, nominal: true, placar: calcularPlacar(votos) },
          voto: meu,
        });
      }
    }
    if (falhas > 0) {
      avisos.push(
        aviso(
          'camara',
          `Não foi possível consultar os votos de ${falhas} ${falhas === 1 ? 'votação' : 'votações'} do período; a lista pode estar incompleta.`,
        ),
      );
    }
    itens.sort((a, b) => (b.votacao.data ?? '').localeCompare(a.votacao.data ?? ''));
    return { casa: 'camara', periodo, votacoesNoPeriodo: votacoes.length, itens, avisos };
  }

  async function votos(casa: Casa, id: string, periodo: Periodo): Promise<VotosParlamentar> {
    if (casa === 'camara') return votosCamara(id, periodo);
    const [, itens] = await Promise.all([
      senado.obterSenador(id),
      senado.listarVotacoesDoSenador(id, periodo.inicio, periodo.fim),
    ]);
    return {
      casa: 'senado',
      periodo,
      votacoesNoPeriodo: itens.length,
      itens: itens.map(({ votacao, voto }) => ({ votacao, voto })),
      avisos: [],
    };
  }

  return { listar, obter, presenca, votos };
}

export type ServicoParlamentares = ReturnType<typeof criarServicoParlamentares>;
