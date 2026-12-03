import { LRUCache } from 'lru-cache';
import { ErroFonte } from './erros.js';
import { Semaforo } from './semaforo.js';

export interface OpcoesClienteHttp {
  /** Nome legível da fonte, usado nas mensagens de erro (ex.: "Câmara dos Deputados"). */
  fonte: string;
  baseUrl: string;
  userAgent: string;
  timeoutMs?: number;
  /** Total de tentativas (a primeira conta). */
  tentativas?: number;
  /** Atraso da 1ª repetição; dobra a cada nova tentativa. */
  backoffBaseMs?: number;
  maxConcorrencia?: number;
  /** TTL padrão do cache em ms. */
  ttlPadraoMs?: number;
  maxEntradasCache?: number;
  /**
   * Teto aproximado, em bytes, do cache desta instância (padrão 32 MiB). Ao estourar, as
   * entradas menos usadas saem; resposta maior que o teto não é guardada.
   */
  maxBytesCache?: number;
  headersPadrao?: Record<string, string>;
  /** Injetáveis para teste. */
  fetchImpl?: typeof fetch;
  dormir?: (ms: number) => Promise<void>;
}

export interface OpcoesRequisicao {
  query?: Record<string, string | number | boolean | undefined | null | Array<string | number>>;
  /** TTL deste pedido em ms; 0 desliga o cache. */
  ttlMs?: number;
  headers?: Record<string, string>;
}

const BYTES_CACHE_PADRAO = 32 * 1024 * 1024;

const dormirPadrao = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Tamanho aproximado (>= 1) do valor em cache: texto bruto ou JSON serializado. */
function tamanhoAproximado(valor: unknown): number {
  const texto = typeof valor === 'string' ? valor : (JSON.stringify(valor) ?? '');
  return Math.max(1, texto.length);
}

export class ClienteHttp {
  readonly fonte: string;
  private readonly opts: Required<
    Pick<
      OpcoesClienteHttp,
      'timeoutMs' | 'tentativas' | 'backoffBaseMs' | 'ttlPadraoMs' | 'baseUrl' | 'userAgent'
    >
  >;
  private readonly headersPadrao: Record<string, string>;
  private readonly fetchImpl: typeof fetch;
  private readonly dormir: (ms: number) => Promise<void>;
  private readonly semaforo: Semaforo;
  private readonly cache: LRUCache<string, { valor: unknown; bytes: number }>;
  private readonly emVoo = new Map<string, Promise<unknown>>();

  constructor(o: OpcoesClienteHttp) {
    this.fonte = o.fonte;
    this.opts = {
      baseUrl: o.baseUrl.replace(/\/+$/, ''),
      userAgent: o.userAgent,
      timeoutMs: o.timeoutMs ?? 10_000,
      tentativas: o.tentativas ?? 3,
      backoffBaseMs: o.backoffBaseMs ?? 500,
      ttlPadraoMs: o.ttlPadraoMs ?? 10 * 60_000,
    };
    this.headersPadrao = o.headersPadrao ?? { Accept: 'application/json' };
    this.fetchImpl = o.fetchImpl ?? ((...a) => fetch(...a));
    this.dormir = o.dormir ?? dormirPadrao;
    this.semaforo = new Semaforo(o.maxConcorrencia ?? 5);
    this.cache = new LRUCache({
      max: o.maxEntradasCache ?? 500,
      maxSize: Math.max(1, Math.floor(o.maxBytesCache ?? BYTES_CACHE_PADRAO)),
      sizeCalculation: (entrada) => entrada.bytes,
    });
  }

  /** Monta a URL final. Aceita caminho relativo à base ou URL absoluta (ex.: link rel=next). */
  montarUrl(caminho: string, query?: OpcoesRequisicao['query']): string {
    const url = /^https?:\/\//i.test(caminho)
      ? new URL(caminho)
      : new URL(this.opts.baseUrl + (caminho.startsWith('/') ? caminho : `/${caminho}`));
    for (const [chave, valor] of Object.entries(query ?? {})) {
      if (valor === undefined || valor === null || valor === '') continue;
      url.searchParams.set(chave, Array.isArray(valor) ? valor.join(',') : String(valor));
    }
    return url.toString();
  }

  /** GET que devolve JSON já interpretado. */
  async getJson<T = unknown>(caminho: string, opcoes: OpcoesRequisicao = {}): Promise<T> {
    return this.requisitar<T>(caminho, opcoes, 'json');
  }

  /** GET que devolve o corpo como texto (útil para XML). */
  async getTexto(caminho: string, opcoes: OpcoesRequisicao = {}): Promise<string> {
    return this.requisitar<string>(caminho, opcoes, 'texto');
  }

  limparCache(): void {
    this.cache.clear();
  }

  private async requisitar<T>(
    caminho: string,
    opcoes: OpcoesRequisicao,
    formato: 'json' | 'texto',
  ): Promise<T> {
    const url = this.montarUrl(caminho, opcoes.query);
    const ttl = opcoes.ttlMs ?? this.opts.ttlPadraoMs;
    const chave = `${formato}:${url}`;

    if (ttl > 0) {
      const emCache = this.cache.get(chave);
      if (emCache) return emCache.valor as T;
      const pendente = this.emVoo.get(chave);
      if (pendente) return pendente as Promise<T>;
    }

    const promessa = this.comRepeticao(url, opcoes.headers, formato).then((valor) => {
      if (ttl > 0) this.cache.set(chave, { valor, bytes: tamanhoAproximado(valor) }, { ttl });
      return valor as T;
    });
    if (ttl > 0) {
      this.emVoo.set(chave, promessa);
      const limpar = () => this.emVoo.delete(chave);
      promessa.then(limpar, limpar);
    }
    return promessa;
  }

  private async comRepeticao(
    url: string,
    headers: Record<string, string> | undefined,
    formato: 'json' | 'texto',
  ): Promise<unknown> {
    let ultimoErro: ErroFonte | undefined;
    for (let tentativa = 1; tentativa <= this.opts.tentativas; tentativa++) {
      try {
        // O espaço no semáforo vale só durante a requisição, não durante o backoff.
        return await this.semaforo.executar(() => this.tentarUmaVez(url, headers, formato));
      } catch (erro) {
        if (!(erro instanceof ErroFonte)) throw erro;
        ultimoErro = erro;
        if (!this.repetivel(erro) || tentativa === this.opts.tentativas) throw erro;
        await this.dormir(this.opts.backoffBaseMs * 2 ** (tentativa - 1));
      }
    }
    throw ultimoErro;
  }

  private repetivel(erro: ErroFonte): boolean {
    return (
      erro.codigo === 'FONTE_TIMEOUT' ||
      erro.codigo === 'FONTE_SEM_CONEXAO' ||
      erro.codigo === 'FONTE_INDISPONIVEL'
    );
  }

  private async tentarUmaVez(
    url: string,
    headers: Record<string, string> | undefined,
    formato: 'json' | 'texto',
  ): Promise<unknown> {
    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), this.opts.timeoutMs);
    let resposta: Response;
    try {
      resposta = await this.fetchImpl(url, {
        method: 'GET',
        signal: controlador.signal,
        headers: { ...this.headersPadrao, 'User-Agent': this.opts.userAgent, ...headers },
      });
      return await this.lerResposta(resposta, formato);
    } catch (erro) {
      if (erro instanceof ErroFonte) throw erro;
      if (controlador.signal.aborted) {
        throw new ErroFonte('FONTE_TIMEOUT', this.fonte, { causa: erro });
      }
      throw new ErroFonte('FONTE_SEM_CONEXAO', this.fonte, { causa: erro });
    } finally {
      clearTimeout(temporizador);
    }
  }

  private async lerResposta(resposta: Response, formato: 'json' | 'texto'): Promise<unknown> {
    const { status } = resposta;
    if (status >= 500) {
      throw new ErroFonte('FONTE_INDISPONIVEL', this.fonte, { statusFonte: status });
    }
    if (status === 429) {
      throw new ErroFonte('FONTE_INDISPONIVEL', this.fonte, { statusFonte: status });
    }
    if (status === 404) {
      throw new ErroFonte('FONTE_NAO_ENCONTRADO', this.fonte, { statusFonte: status });
    }
    if (status >= 400) {
      throw new ErroFonte('FONTE_REQUISICAO_INVALIDA', this.fonte, { statusFonte: status });
    }
    if (formato === 'texto') return resposta.text();
    try {
      return await resposta.json();
    } catch (causa) {
      throw new ErroFonte('FONTE_RESPOSTA_INVALIDA', this.fonte, { causa, statusFonte: status });
    }
  }
}
