import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolverUserAgent } from './http/user-agent.js';

export interface Config {
  /** User-Agent enviado às fontes (env `USER_AGENT`, opcional). */
  userAgent: string;
  port: number;
  /** TTLs de cache em milissegundos. */
  ttl: { listas: number; perfis: number; historico: number };
  /** Limite de requisições por IP à API (`@fastify/rate-limit`). */
  rateLimit: { max: number; janelaMs: number };
  /**
   * Teto TOTAL de memória do cache de respostas, em MB (env `CACHE_MAX_MB`). É dividido em
   * partes iguais entre as fontes (Câmara e Senado), cada uma com seu próprio ClienteHttp.
   */
  cacheMaxMb: number;
  /**
   * Quantos proxies confiáveis ficam na frente da API (env `TRUST_PROXY_HOPS`, padrão 1).
   * No Railway são 2. O IP do usuário é lido a essa distância no fim do `X-Forwarded-For`; o que vem
   * antes pode ser forjado pelo cliente.
   */
  trustProxyHops: number;
  /**
   * Pasta do build do front (env `WEB_DIST`, opcional; relativo = a partir do cwd). Padrão:
   * `apps/web/dist`, achado a partir deste arquivo (vale para `src/` com tsx e `dist/` com node).
   */
  webDist: string;
}

const WEB_DIST_PADRAO = fileURLToPath(new URL('../../web/dist', import.meta.url));

function segundos(valor: string | undefined, padrao: number): number {
  const n = Number(valor);
  return (Number.isFinite(n) && n > 0 ? n : padrao) * 1000;
}

function inteiroPositivo(valor: string | undefined, padrao: number): number {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : padrao;
}

export function lerConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const port = Number(env.PORT);
  return {
    userAgent: resolverUserAgent(env),
    port: Number.isInteger(port) && port > 0 ? port : 3333,
    ttl: {
      listas: segundos(env.CACHE_TTL_LISTAS, 10 * 60),
      perfis: segundos(env.CACHE_TTL_PERFIS, 60 * 60),
      historico: segundos(env.CACHE_TTL_HISTORICO, 24 * 60 * 60),
    },
    rateLimit: {
      max: inteiroPositivo(env.RATE_LIMIT_MAX, 120),
      janelaMs: segundos(env.RATE_LIMIT_JANELA, 60),
    },
    cacheMaxMb: inteiroPositivo(env.CACHE_MAX_MB, 64),
    trustProxyHops: inteiroPositivo(env.TRUST_PROXY_HOPS, 1),
    webDist: env.WEB_DIST?.trim() ? resolve(env.WEB_DIST.trim()) : WEB_DIST_PADRAO,
  };
}
