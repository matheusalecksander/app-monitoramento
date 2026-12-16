import { ClienteHttp, type OpcoesClienteHttp } from '../../http/cliente-http.js';
import { resolverUserAgent } from '../../http/user-agent.js';
import type {
  Evento,
  ItemPauta,
  OrientacaoVoto,
  Parlamentar,
  Proposicao,
  Tramitacao,
  AutorProposicao,
  Votacao,
  Voto,
} from '../../dominio/tipos.js';
import {
  normalizarAutor,
  normalizarEvento,
  normalizarItemPauta,
  normalizarOrientacao,
  normalizarParlamentar,
  normalizarParlamentarDetalhe,
  normalizarProposicao,
  normalizarTramitacao,
  normalizarVotacao,
  normalizarVoto,
} from './normalizadores.js';
import type {
  AutorCamaraDto,
  DeputadoCamaraDto,
  DeputadoDetalheCamaraDto,
  EventoCamaraDto,
  ItemPautaCamaraDto,
  OrgaoCamaraDto,
  OrientacaoCamaraDto,
  ProposicaoDetalheCamaraDto,
  ProposicaoListaCamaraDto,
  RespostaCamara,
  TemaCamaraDto,
  TramitacaoCamaraDto,
  VotacaoCamaraDto,
  VotacaoDetalheCamaraDto,
  VotoCamaraDto,
} from './tipos.js';
import { normalizarProposicaoResumo } from './normalizadores.js';
import type { ProposicaoResumo } from '../../dominio/tipos.js';
import { diasEntre, somarDias } from '../senado/util.js';

export const BASE_URL_CAMARA = 'https://dadosabertos.camara.leg.br/api/v2';
export const FONTE_CAMARA = 'Câmara dos Deputados';

export interface TtlsCamara {
  listas: number;
  perfis: number;
  historico: number;
}

export interface OpcoesClienteCamara {
  ttl?: Partial<TtlsCamara>;
  /** Cliente HTTP já pronto (testes) ou opções para criar um. */
  http?: ClienteHttp;
  httpOpcoes?: Partial<OpcoesClienteHttp>;
  /** Limite de páginas seguidas por consulta, para evitar laços infinitos. */
  maxPaginas?: number;
}

type Query = Record<string, string | number | undefined>;

export interface FiltroPeriodo {
  dataInicio?: string;
  dataFim?: string;
}

/** `/votacoes` e `/proposicoes` respondem 400 a períodos de mais de 3 meses (90 dias sempre passam). */
const MAX_DIAS_CONSULTA = 90;

/** Divide o período em janelas aceitas pela Câmara, da mais recente para a mais antiga. */
function dividirPeriodo({ dataInicio, dataFim }: FiltroPeriodo): FiltroPeriodo[] {
  if (!dataInicio || !dataFim) return [{ dataInicio, dataFim }];
  const janelas: FiltroPeriodo[] = [];
  let fim = dataFim;
  while (diasEntre(dataInicio, fim) > MAX_DIAS_CONSULTA) {
    const inicio = somarDias(fim, -MAX_DIAS_CONSULTA);
    janelas.push({ dataInicio: inicio, dataFim: fim });
    fim = somarDias(inicio, -1);
  }
  return [...janelas, { dataInicio, dataFim: fim }];
}

export class ClienteCamara {
  private readonly http: ClienteHttp;
  private readonly ttl: TtlsCamara;
  private readonly maxPaginas: number;

  constructor(opcoes: OpcoesClienteCamara = {}) {
    this.ttl = {
      listas: 10 * 60_000,
      perfis: 60 * 60_000,
      historico: 24 * 60 * 60_000,
      ...opcoes.ttl,
    };
    this.maxPaginas = opcoes.maxPaginas ?? 100;
    this.http =
      opcoes.http ??
      new ClienteHttp({
        fonte: FONTE_CAMARA,
        baseUrl: BASE_URL_CAMARA,
        userAgent: resolverUserAgent(),
        ttlPadraoMs: this.ttl.listas,
        ...opcoes.httpOpcoes,
      });
  }

  /** Busca um recurso único e devolve `dados`. */
  private async um<T>(caminho: string, ttlMs: number, query?: Query): Promise<T> {
    const r = await this.http.getJson<RespostaCamara<T>>(caminho, { query, ttlMs });
    return r.dados;
  }

  /**
   * Busca uma lista seguindo `rel=next` até acabar. `paginar` só deve ser ligado nos endpoints
   * que aceitam `itens` (a Câmara responde 400 a `itens` em alguns, como /eventos/{id}/deputados).
   */
  private async lista<T>(
    caminho: string,
    ttlMs: number,
    query: Query = {},
    paginar = true,
  ): Promise<T[]> {
    const itens: T[] = [];
    let alvo: string | undefined = caminho;
    let q: Query | undefined = paginar ? { itens: 100, ...query } : query;
    for (let pagina = 0; alvo && pagina < this.maxPaginas; pagina++) {
      const r: RespostaCamara<T[]> = await this.http.getJson(alvo, { query: q, ttlMs });
      itens.push(...r.dados);
      alvo = r.links?.find((l) => l.rel === 'next')?.href;
      q = undefined; // o link next já traz todos os parâmetros
    }
    return itens;
  }

  // Deputados

  async listarDeputados(
    filtros: { nome?: string; siglaUf?: string; siglaPartido?: string } = {},
  ): Promise<Parlamentar[]> {
    const dtos = await this.lista<DeputadoCamaraDto>('/deputados', this.ttl.listas, {
      ...filtros,
      ordem: 'ASC',
      ordenarPor: 'nome',
    });
    return dtos.map(normalizarParlamentar);
  }

  async obterDeputado(id: string | number): Promise<Parlamentar> {
    const dto = await this.um<DeputadoDetalheCamaraDto>(`/deputados/${id}`, this.ttl.perfis);
    return normalizarParlamentarDetalhe(dto);
  }

  /** Eventos em que o deputado registrou presença. */
  async listarEventosDoDeputado(id: string | number, periodo: FiltroPeriodo): Promise<Evento[]> {
    const dtos = await this.lista<EventoCamaraDto>(
      `/deputados/${id}/eventos`,
      this.ttlPorPeriodo(periodo),
      { ...periodo },
    );
    return dtos.map((d) => normalizarEvento(d));
  }

  // Eventos

  async listarEventos(
    filtros: FiltroPeriodo & { codTipoEvento?: number; idOrgao?: number } = {},
  ): Promise<Evento[]> {
    const dtos = await this.lista<EventoCamaraDto>('/eventos', this.ttlPorPeriodo(filtros), {
      ...filtros,
      ordem: 'ASC',
      ordenarPor: 'dataHoraInicio',
    });
    return dtos.map((d) => normalizarEvento(d));
  }

  async obterEvento(id: string | number): Promise<Evento> {
    const dto = await this.um<EventoCamaraDto>(`/eventos/${id}`, this.ttl.listas);
    return normalizarEvento(dto);
  }

  async obterPautaDoEvento(id: string | number): Promise<ItemPauta[]> {
    const dtos = await this.lista<ItemPautaCamaraDto>(
      `/eventos/${id}/pauta`,
      this.ttl.listas,
      {},
      false,
    );
    return dtos.map(normalizarItemPauta);
  }

  async listarPresentesDoEvento(id: string | number): Promise<Parlamentar[]> {
    const dtos = await this.lista<DeputadoCamaraDto>(
      `/eventos/${id}/deputados`,
      this.ttl.listas,
      {},
      false,
    );
    return dtos.map(normalizarParlamentar);
  }

  async listarVotacoesDoEvento(id: string | number): Promise<Votacao[]> {
    const dtos = await this.lista<VotacaoCamaraDto>(
      `/eventos/${id}/votacoes`,
      this.ttl.listas,
      {},
      false,
    );
    return dtos.map((d) => normalizarVotacao(d));
  }

  // Votações

  async listarVotacoes(filtros: FiltroPeriodo & { idOrgao?: number } = {}): Promise<Votacao[]> {
    const partes = await Promise.all(
      dividirPeriodo(filtros).map((janela) =>
        this.lista<VotacaoCamaraDto>('/votacoes', this.ttlPorPeriodo(janela), {
          ...filtros,
          ...janela,
          // `/votacoes` não inclui `dataFim` no resultado (as outras rotas incluem).
          dataFim: janela.dataFim && somarDias(janela.dataFim, 1),
          ordem: 'DESC',
          ordenarPor: 'dataHoraRegistro',
        }),
      ),
    );
    return partes.flat().map((d) => normalizarVotacao(d));
  }

  /** Detalhe da votação com placar e `nominal` calculados a partir dos votos. */
  async obterVotacao(id: string): Promise<Votacao> {
    const [dto, votos] = await Promise.all([
      this.um<VotacaoDetalheCamaraDto>(`/votacoes/${id}`, this.ttl.historico),
      this.listarVotos(id),
    ]);
    return normalizarVotacao(dto, votos);
  }

  async listarVotos(id: string): Promise<Voto[]> {
    const dtos = await this.lista<VotoCamaraDto>(
      `/votacoes/${id}/votos`,
      this.ttl.historico,
      {},
      false,
    );
    return dtos.map(normalizarVoto);
  }

  async listarOrientacoes(id: string): Promise<OrientacaoVoto[]> {
    const dtos = await this.lista<OrientacaoCamaraDto>(
      `/votacoes/${id}/orientacoes`,
      this.ttl.historico,
      {},
      false,
    );
    return dtos.map(normalizarOrientacao);
  }

  // Proposições

  async listarProposicoes(
    filtros: {
      dataApresentacaoInicio?: string;
      dataApresentacaoFim?: string;
      siglaTipo?: string;
      keywords?: string;
    } = {},
  ): Promise<ProposicaoResumo[]> {
    const janelas = dividirPeriodo({
      dataInicio: filtros.dataApresentacaoInicio,
      dataFim: filtros.dataApresentacaoFim,
    });
    const partes = await Promise.all(
      janelas.map(({ dataInicio, dataFim }) =>
        this.lista<ProposicaoListaCamaraDto>('/proposicoes', this.ttl.listas, {
          ...filtros,
          dataApresentacaoInicio: dataInicio,
          dataApresentacaoFim: dataFim,
          ordem: 'DESC',
          ordenarPor: 'id',
        }),
      ),
    );
    // O id não segue a data à risca: reordena para valer a ordem por id entre as janelas.
    return partes
      .flat()
      .sort((a, b) => b.id - a.id)
      .map(normalizarProposicaoResumo);
  }

  /** Detalhe completo: junta detalhe, autores, tramitações e temas. */
  async obterProposicao(id: string | number): Promise<Proposicao> {
    const [dto, autores, tramitacoes, temas] = await Promise.all([
      this.um<ProposicaoDetalheCamaraDto>(`/proposicoes/${id}`, this.ttl.perfis),
      this.lista<AutorCamaraDto>(`/proposicoes/${id}/autores`, this.ttl.perfis, {}, false),
      this.lista<TramitacaoCamaraDto>(`/proposicoes/${id}/tramitacoes`, this.ttl.perfis, {}, false),
      this.lista<TemaCamaraDto>(`/proposicoes/${id}/temas`, this.ttl.perfis, {}, false),
    ]);
    return normalizarProposicao(dto, { autores, tramitacoes, temas });
  }

  async listarAutores(id: string | number): Promise<AutorProposicao[]> {
    const dtos = await this.lista<AutorCamaraDto>(
      `/proposicoes/${id}/autores`,
      this.ttl.perfis,
      {},
      false,
    );
    return dtos.map(normalizarAutor);
  }

  async listarTramitacoes(id: string | number): Promise<Tramitacao[]> {
    const dtos = await this.lista<TramitacaoCamaraDto>(
      `/proposicoes/${id}/tramitacoes`,
      this.ttl.perfis,
      {},
      false,
    );
    return dtos.map(normalizarTramitacao);
  }

  async listarTemas(id: string | number): Promise<string[]> {
    const dtos = await this.lista<TemaCamaraDto>(
      `/proposicoes/${id}/temas`,
      this.ttl.perfis,
      {},
      false,
    );
    return dtos.map((t) => t.tema);
  }

  async listarVotacoesDaProposicao(id: string | number): Promise<Votacao[]> {
    const dtos = await this.lista<VotacaoCamaraDto>(
      `/proposicoes/${id}/votacoes`,
      this.ttl.historico,
      {},
      false,
    );
    return dtos.map((d) => normalizarVotacao(d));
  }

  // Órgãos

  async listarOrgaos(filtros: { sigla?: string } = {}): Promise<OrgaoCamaraDto[]> {
    return this.lista<OrgaoCamaraDto>('/orgaos', this.ttl.perfis, { ...filtros });
  }

  /** Períodos totalmente no passado mudam pouco: usam o TTL de histórico. */
  private ttlPorPeriodo(p: FiltroPeriodo): number {
    if (p.dataFim && p.dataFim < new Date().toISOString().slice(0, 10)) return this.ttl.historico;
    return this.ttl.listas;
  }
}
