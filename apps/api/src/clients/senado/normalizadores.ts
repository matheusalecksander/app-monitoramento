import type {
  AutorProposicao,
  Evento,
  ItemPauta,
  Parlamentar,
  Placar,
  Proposicao,
  ProposicaoResumo,
  ResultadoVotacao,
  Tramitacao,
  Votacao,
  Voto,
} from '../../dominio/tipos.js';
import type {
  AutoriaProcessoDto,
  DetalheSenadorSenadoDto,
  IdentificacaoParlamentarSenadoDto,
  InformeLegislativoDto,
  LicencaSenadoDto,
  MateriaAgendaSenadoDto,
  MateriaPesquisaDto,
  ParlamentarListaSenadoDto,
  ProcessoDetalheSenadoDto,
  ProcessoListaSenadoDto,
  RespostaDetalheMateriaDto,
  RespostaMovimentacaoMateriaDto,
  SessaoAgendaSenadoDto,
  VotacaoSenadoDto,
  VotoSenadoDto,
} from './tipos.js';
import { explicarVoto, tipoDaSigla } from './votos.js';
import { emFrase, normalizarData, numero, texto, toArray } from './util.js';

export const FONTE_SENADO = 'Senado Federal';
const URL_MATERIA = 'https://www25.senado.leg.br/web/atividade/materias/-/materia';
const URL_FOTO = 'https://www.senado.leg.br/senadores/img/fotos-oficiais';

/** A API devolve links em http; o front é servido em https. */
function https(url: string | null | undefined): string | null {
  const t = texto(url);
  return t ? t.replace(/^http:\/\//i, 'https://') : null;
}

// ---------- Parlamentares ----------

export interface OpcoesNormalizarSenador {
  situacao?: string | null;
}

export function normalizarSenador(
  d: ParlamentarListaSenadoDto | IdentificacaoParlamentarSenadoDto,
  opcoes: OpcoesNormalizarSenador = {},
): Parlamentar {
  const ident = 'IdentificacaoParlamentar' in d ? d.IdentificacaoParlamentar : d;
  const mandato = 'IdentificacaoParlamentar' in d ? d.Mandato : undefined;
  const situacao =
    opcoes.situacao !== undefined
      ? opcoes.situacao
      : mandato?.DescricaoParticipacao
        ? `Em exercício (${mandato.DescricaoParticipacao})`
        : null;
  return {
    id: String(ident.CodigoParlamentar),
    casa: 'senado',
    nome: texto(ident.NomeParlamentar) ?? String(ident.CodigoParlamentar),
    partido: texto(ident.SiglaPartidoParlamentar),
    uf: texto(ident.UfParlamentar) ?? texto(mandato?.UfParlamentar),
    fotoUrl: https(ident.UrlFotoParlamentar),
    email: texto(ident.EmailParlamentar),
    situacao,
    urlOficial: https(ident.UrlPaginaParlamentar),
  };
}

export function normalizarSenadorDetalhe(d: DetalheSenadorSenadoDto): Parlamentar {
  const base = normalizarSenador(d.IdentificacaoParlamentar, { situacao: null });
  const tel = toArray(d.Telefones?.Telefone).find((t) => t.IndicadorFax !== 'Sim');
  const social = https(d.IdentificacaoParlamentar.UrlPaginaParticular);
  return {
    ...base,
    detalhes: {
      nomeCivil: texto(d.IdentificacaoParlamentar.NomeCompletoParlamentar),
      dataNascimento: normalizarData(d.DadosBasicosParlamentar?.DataNascimento),
      municipioNascimento: texto(d.DadosBasicosParlamentar?.Naturalidade),
      ufNascimento: texto(d.DadosBasicosParlamentar?.UfNaturalidade),
      condicaoEleitoral: null,
      redesSociais: social ? [social] : [],
      gabinete: {
        sala: null,
        predio: texto(d.DadosBasicosParlamentar?.EnderecoParlamentar),
        telefone: texto(tel?.NumeroTelefone),
        email: base.email,
      },
    },
  };
}

// ---------- Afastamentos ----------

export interface Afastamento {
  id: string | null;
  /** AAAA-MM-DD */
  inicio: string | null;
  /** AAAA-MM-DD; null = sem data de término (em aberto). */
  fim: string | null;
  sigla: string | null;
  descricao: string | null;
}

export function normalizarAfastamento(d: LicencaSenadoDto): Afastamento {
  return {
    id: texto(d.Codigo),
    inicio: normalizarData(d.DataInicio),
    fim: normalizarData(d.DataFim),
    sigla: texto(d.SiglaTipoAfastamento),
    descricao: texto(d.DescricaoTipoAfastamento),
  };
}

// ---------- Proposições (resumo) ----------

export function normalizarProposicaoResumoDeProcesso(d: ProcessoListaSenadoDto): ProposicaoResumo {
  const ident = texto(d.identificacao) ?? '';
  const partes = /^(\S+)\s+(\d+)\/(\d{4})/.exec(ident);
  return {
    id: String(d.codigoMateria ?? d.id),
    casa: 'senado',
    tipo: partes?.[1] ?? ident.split(' ')[0] ?? '',
    numero: numero(partes?.[2]),
    ano: numero(partes?.[3]),
    identificacao: ident,
    ementa: texto(d.ementa),
  };
}

export function normalizarProposicaoResumoLegado(d: MateriaPesquisaDto): ProposicaoResumo {
  return {
    id: String(d.Codigo ?? d.IdentificacaoProcesso ?? ''),
    casa: 'senado',
    tipo: texto(d.Sigla) ?? '',
    numero: numero(d.Numero),
    ano: numero(d.Ano),
    identificacao: texto(d.DescricaoIdentificacao) ?? '',
    ementa: texto(d.Ementa),
  };
}

// ---------- Agenda ----------

export function normalizarItemPauta(m: MateriaAgendaSenadoDto): ItemPauta {
  const apreciacao = texto(m.Apreciacao);
  const ident = texto(m.DescricaoIdentificacaoMateria) ?? '';
  const proposicao: ProposicaoResumo | null = m.CodigoMateria
    ? {
        id: String(m.CodigoMateria),
        casa: 'senado',
        tipo: texto(m.SiglaMateria) ?? '',
        numero: numero(m.NumeroMateria),
        ano: numero(m.AnoMateria),
        identificacao: ident,
        ementa: texto(m.Ementa),
      }
    : null;
  return {
    ordem: numero(m.SequenciaOrdem),
    topico: texto(m.DescricaoTipoPauta),
    proposicao,
    relator: null,
    regime: apreciacao && apreciacao !== '-' ? apreciacao : null,
    situacao: null,
  };
}

export function normalizarSessaoAgenda(s: SessaoAgendaSenadoDto): Evento {
  const data = normalizarData(s.Data);
  const hora = /^\d{2}:\d{2}/.exec(texto(s.Hora) ?? '')?.[0] ?? null;
  const tipo = emFrase(s.TipoSessao) ?? emFrase(s.Evento?.DescricaoTipoEvento);
  const descricao =
    texto(s.Evento?.DescricaoEvento) ??
    ([texto(s.NumeroSessao), tipo].filter(Boolean).join(' - ') || null);
  const pauta = toArray(s.Materias?.Materia)
    .map(normalizarItemPauta)
    .sort((a, b) => (a.ordem ?? Infinity) - (b.ordem ?? Infinity));
  return {
    id: String(s.CodigoSessao ?? `${data ?? 'sem-data'}-${hora ?? ''}`),
    casa: 'senado',
    inicio: data ? (hora ? `${data}T${hora}` : data) : null,
    fim: null,
    tipo,
    descricao,
    local: texto(s.LocalSessao),
    situacao: texto(s.SituacaoSessao),
    pauta,
  };
}

// ---------- Votações ----------

export function idVotacao(
  d: Pick<VotacaoSenadoDto, 'codigoSessao' | 'codigoSessaoVotacao'>,
): string {
  return `${d.codigoSessao}-${d.codigoSessaoVotacao}`;
}

export function votacaoEhSecreta(d: VotacaoSenadoDto): boolean {
  return d.votacaoSecreta === 'S';
}

export function votacaoEhNominal(d: VotacaoSenadoDto): boolean {
  return !votacaoEhSecreta(d) && toArray(d.votos).length > 0;
}

function resultadoDe(v: string | null | undefined): ResultadoVotacao {
  const r = v?.trim().toUpperCase();
  if (r === 'A') return 'aprovada';
  if (r === 'R') return 'rejeitada';
  return 'indefinido';
}

/**
 * Placar: usa os totais oficiais quando existem (votação secreta); senão conta os votos.
 * "Outros" = presentes que não votaram Sim/Não/Abstenção (ex.: P-NRV, presidente, obstrução).
 */
export function calcularPlacar(d: VotacaoSenadoDto): Placar {
  const votos = toArray(d.votos);
  let sim = 0;
  let nao = 0;
  let abst = 0;
  let outros = 0;
  let votouSecreto = 0;
  for (const v of votos) {
    const sigla = v.siglaVotoParlamentar?.trim();
    if (sigla === 'Sim') sim++;
    else if (sigla === 'Não') nao++;
    else if (sigla === 'Abstenção') abst++;
    else if (sigla === 'Votou') votouSecreto++;
    else if (tipoDaSigla(sigla) === 'presente') outros++;
  }
  const tSim = d.totalVotosSim;
  const tNao = d.totalVotosNao;
  const tAbs = d.totalVotosAbstencao;
  if (tSim !== null && tSim !== undefined) {
    const s = Number(tSim);
    const n = Number(tNao ?? 0);
    const a = Number(tAbs ?? 0);
    return { sim: s, nao: n, abstencao: a, outros: Math.max(0, votouSecreto - s - n - a) + outros };
  }
  return { sim, nao, abstencao: abst, outros: outros + votouSecreto };
}

export function normalizarProposicaoDeVotacao(d: VotacaoSenadoDto): ProposicaoResumo | null {
  const codigo = d.codigoMateria ?? d.idProcesso;
  if (codigo === null || codigo === undefined) return null;
  return {
    id: String(codigo),
    casa: 'senado',
    tipo: texto(d.sigla) ?? '',
    numero: numero(d.numero),
    ano: numero(d.ano),
    identificacao: texto(d.identificacao) ?? '',
    ementa: texto(d.ementa),
  };
}

export function normalizarVotacao(d: VotacaoSenadoDto): Votacao {
  return {
    id: idVotacao(d),
    casa: 'senado',
    data: normalizarData(d.dataSessao),
    descricao: texto(d.descricaoVotacao),
    resultado: resultadoDe(d.resultadoVotacao),
    nominal: votacaoEhNominal(d),
    placar: calcularPlacar(d),
    proposicao: normalizarProposicaoDeVotacao(d),
  };
}

export function normalizarVoto(v: VotoSenadoDto): Voto {
  const id = String(v.codigoParlamentar);
  const sigla = texto(v.siglaVotoParlamentar) ?? '';
  return {
    parlamentar: {
      id,
      casa: 'senado',
      nome: texto(v.nomeParlamentar) ?? id,
      partido: texto(v.siglaPartidoParlamentar),
      uf: texto(v.siglaUFParlamentar),
      fotoUrl: `${URL_FOTO}/senador${id}.jpg`,
    },
    voto: sigla,
    votoExplicado: explicarVoto(sigla, v.descricaoVotoParlamentar),
  };
}

/** Votos nominais de uma votação. Votação secreta ou sem votos => lista vazia (não há registro individual). */
export function normalizarVotos(d: VotacaoSenadoDto): Voto[] {
  if (!votacaoEhNominal(d)) return [];
  return toArray(d.votos).map(normalizarVoto);
}

// ---------- Proposição (detalhe) ----------

export function normalizarAutorProcesso(a: AutoriaProcessoDto, indice: number): AutorProposicao {
  const nome = texto(a.autor) ?? '';
  const filiacao = [texto(a.siglaPartido), texto(a.uf)].filter(Boolean).join('/');
  return {
    nome: filiacao ? `${nome} (${filiacao})` : nome,
    tipo: texto(a.descricaoTipo) ?? texto(a.siglaTipo),
    ordemAssinatura: a.ordem ?? indice + 1,
    proponente: true,
  };
}

function dataHoraInforme(i: InformeLegislativoDto): string {
  return texto(i.data) ?? '';
}

export function normalizarTramitacaoProcesso(d: ProcessoDetalheSenadoDto): Tramitacao[] {
  const autuacoes = toArray(d.autuacoes);
  const situacoes = new Map<number, string>();
  for (const a of autuacoes) {
    for (const s of toArray(a.situacoes)) {
      if (s.idTipo !== undefined && s.descricao) situacoes.set(s.idTipo, s.descricao);
    }
  }
  const informes = autuacoes.flatMap((a) => toArray(a.informesLegislativos));
  informes.sort((x, y) => dataHoraInforme(x).localeCompare(dataHoraInforme(y)));
  return informes.map((i, idx) => ({
    data: normalizarData(i.data),
    sequencia: idx + 1,
    orgao: texto(i.colegiado?.sigla) ?? texto(i.enteAdministrativo?.sigla),
    descricao: texto(i.descricao),
    situacao:
      i.idSituacaoIniciada !== null && i.idSituacaoIniciada !== undefined
        ? emFrase(situacoes.get(i.idSituacaoIniciada))
        : null,
    despacho: null,
  }));
}

/** Converte a indexação do Senado (" ALTERAÇÃO ,  LEI FEDERAL ,") em lista de termos. */
export function separarIndexacao(v: string | null | undefined): string[] {
  return (texto(v) ?? '')
    .split(',')
    .map((t) => t.replace(/\.$/, '').trim().toLowerCase())
    .filter(Boolean);
}

export function normalizarProposicaoDetalhe(d: ProcessoDetalheSenadoDto): Proposicao {
  const codigo = d.codigoMateria ?? d.id;
  const ident = texto(d.identificacao) ?? '';
  const partes = /^(\S+)\s+(\d+)\/(\d{4})/.exec(ident);
  const autoresDto = toArray(d.documento?.autoria);
  const autores = (autoresDto.length ? autoresDto : toArray(d.autoriaIniciativa)).map(
    normalizarAutorProcesso,
  );
  if (autores.length === 0 && texto(d.documento?.resumoAutoria)) {
    autores.push({
      nome: texto(d.documento?.resumoAutoria) ?? '',
      tipo: null,
      ordemAssinatura: 1,
      proponente: true,
    });
  }
  const autuacoes = toArray(d.autuacoes);
  const ultima = autuacoes[autuacoes.length - 1];
  const base: Proposicao = {
    id: String(codigo),
    casa: 'senado',
    tipo: texto(d.sigla) ?? partes?.[1] ?? '',
    numero: numero(d.numero) ?? numero(partes?.[2]),
    ano: numero(d.ano) ?? numero(partes?.[3]),
    identificacao: ident,
    ementa: texto(d.conteudo?.ementa),
    // O Senado não publica "ementa detalhada"; a indexação vai em `keywords`.
    ementaDetalhada: null,
    dataApresentacao: normalizarData(d.documento?.dataApresentacao),
    situacaoAtual: emFrase(d.situacaoAtual),
    orgaoAtual:
      texto(ultima?.siglaColegiadoControleAtual) ??
      texto(ultima?.nomeColegiadoControleAtual) ??
      texto(ultima?.siglaEnteControleAtual),
    autores,
    tramitacao: normalizarTramitacaoProcesso(d),
    urlTextoIntegral: https(d.documento?.url),
    urlOficial: `${URL_MATERIA}/${codigo}`,
    resumo: null,
    keywords: separarIndexacao(d.documento?.indexacao),
    temas: toArray(d.classificacoes)
      .map((c) => texto(c.descricao))
      .filter((t): t is string => t !== null),
  };
  return { ...base, resumo: montarResumoOficial(base) };
}

/** Versão a partir dos serviços legados `/materia` (fallback). */
export function normalizarProposicaoLegada(
  detalhe: RespostaDetalheMateriaDto,
  movimentacao: RespostaMovimentacaoMateriaDto | null,
  urlTexto: string | null,
): Proposicao {
  const m = detalhe.DetalheMateria?.Materia;
  const id = m?.IdentificacaoMateria;
  const dados = m?.DadosBasicosMateria;
  const autuacoes = toArray(movimentacao?.MovimentacaoMateria?.Materia?.Autuacoes?.Autuacao);
  const informes = autuacoes
    .flatMap((a) => toArray(a.InformesLegislativos?.InformeLegislativo))
    .sort((x, y) => (x.Data ?? '').localeCompare(y.Data ?? ''));
  const situacao = autuacoes
    .flatMap((a) => toArray(a.SituacoesAtuais?.SituacaoAtual))
    .map((s) => s.DescricaoSituacao)
    .pop();
  const ultimo = informes[informes.length - 1];
  const codigo = id?.CodigoMateria ?? '';
  const base: Proposicao = {
    id: String(codigo),
    casa: 'senado',
    tipo: texto(id?.SiglaSubtipoMateria) ?? '',
    numero: numero(id?.NumeroMateria),
    ano: numero(id?.AnoMateria),
    identificacao: texto(id?.DescricaoIdentificacaoMateria) ?? '',
    ementa: texto(dados?.EmentaMateria),
    ementaDetalhada: null,
    dataApresentacao: normalizarData(dados?.DataApresentacao),
    situacaoAtual: emFrase(situacao),
    orgaoAtual: texto(ultimo?.Colegiado?.SiglaColegiado) ?? texto(ultimo?.Local?.SiglaLocal),
    autores: texto(dados?.Autor)
      ? [{ nome: texto(dados?.Autor) ?? '', tipo: null, ordemAssinatura: 1, proponente: true }]
      : [],
    tramitacao: informes.map((i, idx) => ({
      data: normalizarData(i.Data),
      sequencia: idx + 1,
      orgao: texto(i.Colegiado?.SiglaColegiado) ?? texto(i.Local?.SiglaLocal),
      descricao: texto(i.Descricao),
      situacao: null,
      despacho: null,
    })),
    urlTextoIntegral: https(urlTexto),
    urlOficial: `${URL_MATERIA}/${codigo}`,
    resumo: null,
    keywords: separarIndexacao(dados?.IndexacaoMateria),
    temas: toArray(m?.Classificacoes?.Classificacao)
      .map((c) => texto(c.DescricaoClasse))
      .filter((t): t is string => t !== null),
  };
  return { ...base, resumo: montarResumoOficial(base) };
}

// ---------- Resumo oficial ----------

type EntradaResumo = Pick<
  Proposicao,
  | 'identificacao'
  | 'ementa'
  | 'ementaDetalhada'
  | 'keywords'
  | 'temas'
  | 'autores'
  | 'situacaoAtual'
  | 'orgaoAtual'
>;

/**
 * Resumo montado só com dados oficiais (ementa, ementa detalhada, indexação,
 * temas, autores e situação atual). Nenhum texto é gerado por modelo.
 */
export function montarResumoOficial(p: EntradaResumo): string | null {
  const frases: string[] = [];
  const fim = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
  if (p.ementa) frases.push(fim(p.ementa));
  if (p.ementaDetalhada) frases.push(fim(p.ementaDetalhada));
  if (p.temas.length) frases.push(`Tema: ${p.temas.join('; ')}.`);
  if (p.keywords.length) frases.push(`Assuntos indexados: ${p.keywords.join(', ')}.`);
  const nomes = p.autores.map((a) => a.nome).filter(Boolean);
  if (nomes.length) {
    frases.push(
      nomes.length === 1
        ? `Autoria: ${nomes[0]}.`
        : `Autoria: ${nomes.slice(0, 5).join('; ')}${nomes.length > 5 ? ` e mais ${nomes.length - 5}` : ''}.`,
    );
  }
  if (p.situacaoAtual) {
    frases.push(
      `Situação atual: ${p.situacaoAtual}${p.orgaoAtual ? ` (órgão: ${p.orgaoAtual})` : ''}.`,
    );
  }
  return frases.length ? frases.join(' ') : null;
}
