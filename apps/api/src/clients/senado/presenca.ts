import type { Evento } from '../../dominio/tipos.js';
import type { Afastamento } from './normalizadores.js';
import type { VotacaoSenadoDto } from './tipos.js';
import { tipoDaSigla } from './votos.js';
import { normalizarData, toArray } from './util.js';

export const METODOLOGIA_PRESENCA_SENADO =
  'O Senado não publica uma lista de frequência. Este é um indicador calculado a partir das ' +
  'votações em que o plenário registra, senador por senador, quem votou, quem estava presente ' +
  'e quem não compareceu (votações nominais e secretas; as simbólicas não entram). ' +
  'Contamos uma sessão como "presença" se o senador registrou voto ou presença em ao menos ' +
  'uma votação dela. Sessões em que ele estava de licença ou afastado (inclusive quando o ' +
  'suplente assumiu) não entram na conta. Ausências justificadas, como missão oficial ou ' +
  'atividade parlamentar, contam como ausência, mas aparecem separadas. ' +
  'O percentual é presenças dividido pelas sessões consideradas. ' +
  'Ele não mede todo o trabalho do senador, que também atua em comissões, relatorias e no estado.';

const TIPOS_SESSAO: Record<string, string> = {
  DOR: 'Sessão deliberativa ordinária',
  DEX: 'Sessão deliberativa extraordinária',
  NDE: 'Sessão não deliberativa',
  ESP: 'Sessão especial',
  SOL: 'Sessão solene',
  PRE: 'Sessão preparatória',
};

export type SituacaoNaSessao = 'presente' | 'ausente' | 'ausenteJustificada' | 'afastado';

export interface SessaoPresenca {
  codigoSessao: string;
  data: string;
  situacao: SituacaoNaSessao;
}

export interface PresencaSenador {
  sessoesNoPeriodo: number;
  presencas: number;
  /** 0 a 100, uma casa decimal. null quando não há sessões a considerar no período. */
  percentual: number | null;
  /** Sessões em que o senador esteve presente. */
  eventos: Evento[];
  metodologia: string;
  /** Extras para a interface explicar o número. */
  ausencias: number;
  ausenciasJustificadas: number;
  sessoesComAfastamento: number;
  sessoes: SessaoPresenca[];
}

export interface EntradaPresenca {
  codigoSenador: string;
  /** AAAA-MM-DD, inclusive. */
  inicio: string;
  /** AAAA-MM-DD, inclusive. */
  fim: string;
  /** Votações do plenário no período, com a lista de votos (de qualquer senador). */
  votacoes: readonly VotacaoSenadoDto[];
  /** Licenças e afastamentos do senador. */
  afastamentos?: readonly Afastamento[];
}

/** Siglas de ausência justificada (o senador estava em trabalho oficial). */
const JUSTIFICADAS = new Set(['AP', 'MIS', 'REP', 'L1', 'L4', 'L6', 'AUS']);

export function dentroDeAfastamento(data: string, afastamentos: readonly Afastamento[]): boolean {
  return afastamentos.some((a) => {
    if (!a.inicio || data < a.inicio) return false;
    return a.fim === null || data <= a.fim;
  });
}

export function calcularPresenca(e: EntradaPresenca): PresencaSenador {
  const afastamentos = e.afastamentos ?? [];
  const sessoesMap = new Map<string, VotacaoSenadoDto[]>();
  for (const v of e.votacoes) {
    const data = normalizarData(v.dataSessao);
    if (!data || data < e.inicio || data > e.fim) continue;
    const chave = String(v.codigoSessao);
    const lista = sessoesMap.get(chave);
    if (lista) lista.push(v);
    else sessoesMap.set(chave, [v]);
  }

  const sessoes: SessaoPresenca[] = [];
  const eventos: Evento[] = [];
  for (const [codigoSessao, votacoes] of sessoesMap) {
    const primeira = votacoes[0];
    if (!primeira) continue;
    const data = normalizarData(primeira.dataSessao);
    if (!data) continue;
    const registros = votacoes
      .flatMap((v) => toArray(v.votos))
      .filter((x) => String(x.codigoParlamentar) === e.codigoSenador);
    // Sem registro do senador: ele não estava em exercício nessa sessão (ex.: suplente no lugar).
    if (registros.length === 0) continue;

    const siglas = registros.map((r) => r.siglaVotoParlamentar?.trim() ?? '');
    const tipos = siglas.map((s) => tipoDaSigla(s));
    let situacao: SituacaoNaSessao | null = null;
    if (tipos.some((t) => t === 'voto' || t === 'presente')) situacao = 'presente';
    else if (tipos.includes('ausente')) {
      if (dentroDeAfastamento(data, afastamentos)) situacao = 'afastado';
      else situacao = siglas.some((s) => JUSTIFICADAS.has(s)) ? 'ausenteJustificada' : 'ausente';
    } else if (tipos.includes('afastado')) situacao = 'afastado';
    if (!situacao) continue; // só registros neutros

    sessoes.push({ codigoSessao, data, situacao });
    if (situacao === 'presente') {
      eventos.push({
        id: codigoSessao,
        casa: 'senado',
        inicio: data,
        fim: null,
        tipo: TIPOS_SESSAO[primeira.siglaTipoSessao ?? ''] ?? 'Sessão do plenário',
        descricao: primeira.numeroSessao
          ? `Sessão nº ${primeira.numeroSessao} do Senado Federal`
          : 'Sessão do Senado Federal',
        local: 'Plenário do Senado Federal',
        situacao: 'Presente',
        pauta: [],
      });
    }
  }

  sessoes.sort(
    (a, b) => a.data.localeCompare(b.data) || a.codigoSessao.localeCompare(b.codigoSessao),
  );
  eventos.sort((a, b) => (a.inicio ?? '').localeCompare(b.inicio ?? ''));

  const presencas = sessoes.filter((s) => s.situacao === 'presente').length;
  const ausencias = sessoes.filter((s) => s.situacao === 'ausente').length;
  const ausenciasJustificadas = sessoes.filter((s) => s.situacao === 'ausenteJustificada').length;
  const sessoesComAfastamento = sessoes.filter((s) => s.situacao === 'afastado').length;
  const sessoesNoPeriodo = presencas + ausencias + ausenciasJustificadas;
  return {
    sessoesNoPeriodo,
    presencas,
    percentual:
      sessoesNoPeriodo === 0 ? null : Math.round((presencas / sessoesNoPeriodo) * 1000) / 10,
    eventos,
    metodologia: METODOLOGIA_PRESENCA_SENADO,
    ausencias,
    ausenciasJustificadas,
    sessoesComAfastamento,
    sessoes,
  };
}
