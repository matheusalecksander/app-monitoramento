import { ClienteHttp, type OpcoesClienteHttp } from '../../http/cliente-http.js';
import { resolverUserAgent } from '../../http/user-agent.js';
import { BASE_URL_SENADO, criarClienteSenado } from './cliente-senado.js';
import { FONTE_SENADO } from './normalizadores.js';
import type { ObterJson, TtlSenado } from './tipos.js';

export type TtlsSenado = Record<TtlSenado, number>;

export interface OpcoesClienteSenado {
  /** TTLs em ms (padrão: os mesmos da Câmara, 10 min, 1 h e 24 h). */
  ttl?: Partial<TtlsSenado>;
  /** Cliente HTTP já pronto (testes) ou opções para criar um. */
  http?: ClienteHttp;
  httpOpcoes?: Partial<OpcoesClienteHttp>;
}

/** Cria o transporte `ObterJson` do Senado sobre um `ClienteHttp`, traduzindo o `ttl` simbólico para ms. */
export function criarObterJsonSenado(opcoes: OpcoesClienteSenado = {}): ObterJson {
  const ttl: TtlsSenado = {
    listas: 10 * 60_000,
    perfis: 60 * 60_000,
    historico: 24 * 60 * 60_000,
    ...opcoes.ttl,
  };
  const http =
    opcoes.http ??
    new ClienteHttp({
      fonte: FONTE_SENADO,
      baseUrl: BASE_URL_SENADO,
      userAgent: resolverUserAgent(),
      ttlPadraoMs: ttl.listas,
      ...opcoes.httpOpcoes,
      headersPadrao: { Accept: 'application/json', ...opcoes.httpOpcoes?.headersPadrao },
    });
  return <T>(caminho: string, o?: { ttl?: TtlSenado }) =>
    http.getJson<T>(caminho, { ttlMs: ttl[o?.ttl ?? 'listas'] });
}

/** Cliente do Senado já ligado ao HTTP real, simétrico ao `ClienteCamara`. */
export function criarClienteSenadoHttp(opcoes: OpcoesClienteSenado = {}) {
  return criarClienteSenado(criarObterJsonSenado(opcoes));
}
