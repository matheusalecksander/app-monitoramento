/**
 * Dicionário das siglas de voto/comparecimento registradas pelo Senado em
 * votações do plenário. Base: `GET /plenario/lista/tiposComparecimento` e valores
 * observados em `GET /votacao` (29/10/2026).
 *
 * `tipo` orienta o cálculo de presença:
 * - `voto`: registrou voto (Sim, Não, Abstenção, voto secreto);
 * - `presente`: estava presente sem voto a favor/contra (ex.: P-NRV, presidente);
 * - `ausente`: não estava na votação (ausência justificada ou não);
 * - `afastado`: licença/afastamento do mandato (não conta contra o senador);
 * - `neutro`: registro que não diz nada sobre presença.
 */
export type TipoSiglaVoto = 'voto' | 'presente' | 'ausente' | 'afastado' | 'neutro';

export interface InfoSiglaVoto {
  tipo: TipoSiglaVoto;
  explicacao: string;
}

const licenca = (texto: string): InfoSiglaVoto => ({ tipo: 'afastado', explicacao: texto });
const ausente = (texto: string): InfoSiglaVoto => ({ tipo: 'ausente', explicacao: texto });
const presente = (texto: string): InfoSiglaVoto => ({ tipo: 'presente', explicacao: texto });
const neutro = (texto: string): InfoSiglaVoto => ({ tipo: 'neutro', explicacao: texto });

export const SIGLAS_VOTO_SENADO: Readonly<Record<string, InfoSiglaVoto>> = {
  Sim: { tipo: 'voto', explicacao: 'Votou a favor.' },
  Não: { tipo: 'voto', explicacao: 'Votou contra.' },
  Abstenção: {
    tipo: 'voto',
    explicacao: 'Não votou a favor nem contra, mas registrou presença na votação.',
  },
  Votou: {
    tipo: 'voto',
    explicacao:
      'Votou em votação secreta. O Senado divulga que o senador votou, mas não como votou.',
  },
  VO: { tipo: 'voto', explicacao: 'Votou.' },
  'P-NRV': presente(
    'Estava presente, mas não registrou voto no painel (não votou nem a favor nem contra).',
  ),
  'P-OD': presente(
    'Estava presente, mas em obstrução declarada: não votou para tentar atrasar ou impedir a votação.',
  ),
  OB: presente('Em obstrução declarada: não votou para tentar atrasar ou impedir a votação.'),
  Presidente: presente(
    'Presidia a sessão. Pelo Regimento, o presidente só vota em situações específicas (como empate ou votação secreta).',
  ),
  PR: presente('Presidiu a votação.'),
  PS: presente('Presidiu a sessão.'),
  SF: presente('Presente no Senado Federal.'),
  PSF: presente('Presente no Senado Federal.'),
  MER: presente('Presente no Parlamento do Mercosul.'),
  NCom: ausente('Não compareceu à sessão.'),
  NR: ausente('Não registrou voto.'),
  AUS: ausente('Comunicou que estaria ausente.'),
  AP: ausente(
    'Em atividade parlamentar fora do plenário (por exemplo, missão oficial ou reunião de trabalho). Ausência justificada.',
  ),
  MIS: ausente('Em missão oficial do Senado, no Brasil ou no exterior. Ausência justificada.'),
  REP: ausente(
    'Representando o Senado em solenidade nacional ou internacional. Ausência justificada.',
  ),
  L1: ausente('Licença para missão política ou cultural de interesse parlamentar.'),
  L4: ausente('Licença para representar a Casa no país ou no exterior.'),
  L6: ausente('Licença para solenidade internacional, nacional ou regional.'),
  AFO: licenca('Afastado do exercício do mandato.'),
  CAS: licenca('Afastado por cassação do registro ou diploma pela Justiça Eleitoral.'),
  DIS: licenca('Afastado por dissolução da Casa.'),
  DJ: licenca('Afastado por decisão judicial.'),
  EP: licenca('No exercício da Presidência da República.'),
  EPR: licenca('No exercício da Presidência da República.'),
  FAL: licenca('Mandato encerrado por falecimento.'),
  GR: licenca('Afastado por pertencer a grupo de risco.'),
  IL: licenca('Licença interrompida.'),
  IMP: licenca('Mandato impugnado.'),
  L2: licenca('Licença para tratamento de saúde.'),
  L3: licenca('Licença particular (assuntos pessoais).'),
  L5: licenca('Licença para candidatura à Presidência ou Vice-Presidência.'),
  L7: licenca('Licença prevista em dispositivo não especificado.'),
  LA: licenca('Licença à adotante.'),
  LAF: licenca('Licença por doença de pessoa da família.'),
  LAP: licenca('Licença-paternidade ou licença à adotante.'),
  LC: licenca('Licença para candidatura à Presidência ou Vice-Presidência.'),
  LCS: licenca('Licença com convocação de suplente (mais de 120 dias).'),
  LEG: licenca('Licença para eleições gerais.'),
  LG: licenca('Licença à gestante.'),
  LGA: licenca('Licença para casamento.'),
  LL: licenca('Afastado por privação de liberdade.'),
  LN: licenca('Licença por luto (nojo).'),
  LP: licenca('Licença particular (assuntos pessoais).'),
  LPA: licenca('Licença particular (assuntos pessoais).'),
  LS: licenca('Licença para tratamento de saúde.'),
  LSP: licenca('Licença de saúde e particular.'),
  PER: licenca('Mandato encerrado por perda de mandato.'),
  REN: licenca('Mandato encerrado por renúncia.'),
  TER: licenca('Mandato encerrado por término.'),
  NA: neutro('Dispositivo não citado: o registro não se aplica a este senador nesta votação.'),
  NH: neutro('Não houve votação.'),
  RET: neutro('Retorno do titular ao mandato.'),
  RR: neutro('Requerimento de retirada.'),
  SI: neutro('Votação simbólica: não há registro de como cada senador votou.'),
  VS: neutro('Votação secreta.'),
};

const EXPLICACAO_DESCONHECIDA = 'Registro sem explicação cadastrada pelo Senado.';

/** Procura uma sigla no dicionário (tolerante a espaços e a "Presidente (art. 51 RISF)"). */
export function infoSiglaVoto(sigla: string | null | undefined): InfoSiglaVoto | null {
  const s = sigla?.trim();
  if (!s) return null;
  const direto = SIGLAS_VOTO_SENADO[s];
  if (direto) return direto;
  if (/^presidente\b/i.test(s)) return SIGLAS_VOTO_SENADO['Presidente'] ?? null;
  return null;
}

/** Explicação em português simples de uma sigla de voto; `descricao` é o texto oficial, usado se a sigla for desconhecida. */
export function explicarVoto(
  sigla: string | null | undefined,
  descricao?: string | null,
): string | null {
  if (!sigla?.trim()) return null;
  const info = infoSiglaVoto(sigla);
  if (info) return info.explicacao;
  const d = descricao?.trim();
  return d ? `${d}.` : EXPLICACAO_DESCONHECIDA;
}

/** Tipo de uma sigla para cálculo de presença; siglas desconhecidas são neutras. */
export function tipoDaSigla(sigla: string | null | undefined): TipoSiglaVoto {
  return infoSiglaVoto(sigla)?.tipo ?? 'neutro';
}
