import type {
  AutorProposicao,
  Evento,
  ItemPauta,
  OrientacaoVoto,
  Parlamentar,
  Placar,
  Proposicao,
  ProposicaoResumo,
  Tramitacao,
  Votacao,
  Voto,
} from '../../dominio/tipos.js';
import type {
  AutorCamaraDto,
  DeputadoCamaraDto,
  DeputadoDetalheCamaraDto,
  EventoCamaraDto,
  ItemPautaCamaraDto,
  OrientacaoCamaraDto,
  ProposicaoDetalheCamaraDto,
  ProposicaoResumoCamaraDto,
  TemaCamaraDto,
  TramitacaoCamaraDto,
  VotacaoCamaraDto,
  VotacaoDetalheCamaraDto,
  VotoCamaraDto,
} from './tipos.js';

const URL_DEPUTADO = 'https://www.camara.leg.br/deputados';
const URL_PROPOSICAO = 'https://www.camara.leg.br/propostas-legislativas';

/** Explicação em linguagem simples de cada tipo de voto registrado pela Câmara. */
export const EXPLICACAO_VOTO_CAMARA: Record<string, string> = {
  Sim: 'Votou a favor.',
  Não: 'Votou contra.',
  Abstenção: 'Não votou a favor nem contra, mas registrou presença na votação.',
  Obstrução:
    'Tática para atrasar ou impedir a votação: o parlamentar não vota e orienta que a sessão não avance.',
  'Artigo 17':
    'O presidente da sessão não vota, conforme o artigo 17 do Regimento Interno; ele só vota em caso de empate ou votação secreta.',
};

function texto(v: string | null | undefined): string | null {
  const t = v?.replace(/\s+/g, ' ').trim();
  return t ? t : null;
}

function numero(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function idDeUri(uri: string | null | undefined): string | null {
  if (!uri) return null;
  const m = /\/([^/]+)\/?$/.exec(uri);
  return m?.[1] ?? null;
}

export function normalizarParlamentar(d: DeputadoCamaraDto): Parlamentar {
  return {
    id: String(d.id),
    casa: 'camara',
    nome: d.nome,
    partido: d.siglaPartido ?? null,
    uf: d.siglaUf ?? null,
    fotoUrl: d.urlFoto ?? null,
    email: d.email ?? null,
    situacao: null,
    urlOficial: `${URL_DEPUTADO}/${d.id}`,
  };
}

export function normalizarParlamentarDetalhe(d: DeputadoDetalheCamaraDto): Parlamentar {
  const s = d.ultimoStatus;
  const g = s.gabinete;
  return {
    ...normalizarParlamentar({ ...s, id: d.id, nome: s.nomeEleitoral ?? s.nome }),
    email: s.email ?? g?.email ?? null,
    situacao: s.situacao ?? null,
    detalhes: {
      nomeCivil: d.nomeCivil ?? null,
      dataNascimento: d.dataNascimento ?? null,
      municipioNascimento: d.municipioNascimento ?? null,
      ufNascimento: d.ufNascimento ?? null,
      condicaoEleitoral: s.condicaoEleitoral ?? null,
      redesSociais: d.redeSocial ?? [],
      gabinete: g
        ? {
            sala: g.sala ?? null,
            predio: g.predio ?? null,
            telefone: g.telefone ?? null,
            email: g.email ?? null,
          }
        : null,
    },
  };
}

export function identificacaoProposicao(
  tipo: string,
  numeroProp: number | null,
  ano: number | null,
): string {
  if (numeroProp === null) return tipo;
  return ano ? `${tipo} ${numeroProp}/${ano}` : `${tipo} ${numeroProp}`;
}

export function normalizarProposicaoResumo(d: ProposicaoResumoCamaraDto): ProposicaoResumo {
  const n = numero(d.numero);
  const ano = numero(d.ano);
  return {
    id: String(d.id),
    casa: 'camara',
    tipo: d.siglaTipo,
    numero: n,
    ano,
    identificacao: identificacaoProposicao(d.siglaTipo, n, ano),
    ementa: texto(d.ementa),
  };
}

export function normalizarItemPauta(d: ItemPautaCamaraDto): ItemPauta {
  return {
    ordem: d.ordem ?? null,
    topico: texto(d.topico),
    proposicao: d.proposicao_ ? normalizarProposicaoResumo(d.proposicao_) : null,
    relator: d.relator?.nome ?? null,
    regime: texto(d.regime),
    situacao: texto(d.situacaoItem),
  };
}

export function normalizarEvento(d: EventoCamaraDto, pauta: ItemPauta[] = []): Evento {
  return {
    id: String(d.id),
    casa: 'camara',
    inicio: d.dataHoraInicio ?? null,
    fim: d.dataHoraFim ?? null,
    tipo: d.descricaoTipo ?? null,
    descricao: texto(d.descricao),
    local: d.localCamara?.nome ?? d.localExterno ?? null,
    situacao: d.situacao ?? null,
    pauta,
  };
}

export function resultadoDaAprovacao(aprovacao: number | null | undefined): Votacao['resultado'] {
  if (aprovacao === 1) return 'aprovada';
  if (aprovacao === 0) return 'rejeitada';
  return 'indefinido';
}

export function calcularPlacar(votos: Voto[]): Placar {
  const placar: Placar = { sim: 0, nao: 0, abstencao: 0, outros: 0 };
  for (const v of votos) {
    if (v.voto === 'Sim') placar.sim++;
    else if (v.voto === 'Não') placar.nao++;
    else if (v.voto === 'Abstenção') placar.abstencao++;
    else placar.outros++;
  }
  return placar;
}

export function normalizarVoto(d: VotoCamaraDto): Voto {
  const p = normalizarParlamentar(d.deputado_);
  return {
    parlamentar: {
      id: p.id,
      casa: p.casa,
      nome: p.nome,
      partido: p.partido,
      uf: p.uf,
      fotoUrl: p.fotoUrl,
    },
    voto: d.tipoVoto,
    votoExplicado: EXPLICACAO_VOTO_CAMARA[d.tipoVoto] ?? null,
  };
}

function proposicaoDaVotacao(d: VotacaoCamaraDto | VotacaoDetalheCamaraDto) {
  const afetada = 'proposicoesAfetadas' in d ? d.proposicoesAfetadas?.[0] : undefined;
  if (afetada) return normalizarProposicaoResumo(afetada);
  const id = idDeUri(d.uriProposicaoObjeto);
  if (id && d.proposicaoObjeto) {
    const m = /^(\S+)\s+(\d+)\/(\d+)$/.exec(d.proposicaoObjeto);
    return {
      id,
      casa: 'camara' as const,
      tipo: m?.[1] ?? d.proposicaoObjeto,
      numero: m ? Number(m[2]) : null,
      ano: m ? Number(m[3]) : null,
      identificacao: d.proposicaoObjeto,
      ementa: null,
    };
  }
  return null;
}

/**
 * Normaliza uma votação. Sem a lista de votos (listagens), `nominal` fica falso e o placar zerado:
 * a API só informa os votos individuais em `/votacoes/{id}/votos`. Com a lista vazia, a votação
 * é simbólica (`nominal: false`).
 */
export function normalizarVotacao(
  d: VotacaoCamaraDto | VotacaoDetalheCamaraDto,
  votos: Voto[] = [],
): Votacao {
  return {
    id: d.id,
    casa: 'camara',
    data: d.dataHoraRegistro ?? d.data ?? null,
    descricao: texto(d.descricao),
    resultado: resultadoDaAprovacao(d.aprovacao),
    nominal: votos.length > 0,
    placar: calcularPlacar(votos),
    proposicao: proposicaoDaVotacao(d),
  };
}

export function normalizarOrientacao(d: OrientacaoCamaraDto): OrientacaoVoto {
  return { partidoOuBloco: d.siglaPartidoBloco, orientacao: d.orientacaoVoto };
}

export function normalizarAutor(d: AutorCamaraDto): AutorProposicao {
  return {
    nome: d.nome,
    tipo: d.tipo ?? null,
    ordemAssinatura: d.ordemAssinatura ?? null,
    proponente: d.proponente === true || d.proponente === 1,
  };
}

export function normalizarTramitacao(d: TramitacaoCamaraDto): Tramitacao {
  return {
    data: d.dataHora ?? null,
    sequencia: d.sequencia ?? null,
    orgao: d.siglaOrgao ?? null,
    descricao: texto(d.descricaoTramitacao),
    situacao: texto(d.descricaoSituacao),
    despacho: texto(d.despacho),
  };
}

export function separarKeywords(keywords: string | null | undefined): string[] {
  return (keywords ?? '')
    .split(/\s*(?:,|;|\.\s*_)\s*/)
    .map((k) => k.replace(/\.$/, '').trim())
    .filter(Boolean);
}

/** Resumo montado só com dados oficiais (PRD seção 6): ementa, situação, temas e autores. */
export function montarResumo(p: Omit<Proposicao, 'resumo'>): string | null {
  const partes: string[] = [];
  const base = p.ementaDetalhada ?? p.ementa;
  if (base) partes.push(base.endsWith('.') ? base : `${base}.`);
  if (p.situacaoAtual) {
    partes.push(`Situação atual: ${p.situacaoAtual}${p.orgaoAtual ? ` (${p.orgaoAtual})` : ''}.`);
  }
  if (p.temas.length) partes.push(`Temas: ${p.temas.join(', ')}.`);
  const autores = p.autores.map((a) => a.nome);
  if (autores.length) partes.push(`Autoria: ${autores.join(', ')}.`);
  return partes.length ? partes.join(' ') : null;
}

export function normalizarProposicao(
  d: ProposicaoDetalheCamaraDto,
  extras: {
    autores?: AutorCamaraDto[];
    tramitacoes?: TramitacaoCamaraDto[];
    temas?: TemaCamaraDto[];
  } = {},
): Proposicao {
  const resumo = normalizarProposicaoResumo(d);
  const status = d.statusProposicao;
  const parcial: Omit<Proposicao, 'resumo'> = {
    ...resumo,
    ementaDetalhada: texto(d.ementaDetalhada),
    dataApresentacao: d.dataApresentacao ?? null,
    situacaoAtual: texto(status?.descricaoSituacao),
    orgaoAtual: status?.siglaOrgao ?? null,
    autores: (extras.autores ?? []).map(normalizarAutor),
    tramitacao: (extras.tramitacoes ?? []).map(normalizarTramitacao),
    urlTextoIntegral: d.urlInteiroTeor ?? null,
    urlOficial: `${URL_PROPOSICAO}/${d.id}`,
    keywords: separarKeywords(d.keywords),
    temas: (extras.temas ?? []).map((t) => t.tema),
  };
  return { ...parcial, resumo: montarResumo(parcial) };
}
