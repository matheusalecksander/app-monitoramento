import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { lerConfig } from '../src/config.js';
import { USER_AGENT_PADRAO } from '../src/http/user-agent.js';

describe('lerConfig', () => {
  it('usa padrões de 10 min, 1 h e 24 h', () => {
    expect(lerConfig({})).toEqual({
      userAgent:
        'MonitorDoCongresso/0.1 (+https://github.com/matheusalecksander/app-monitoramento)',
      port: 3333,
      ttl: { listas: 600_000, perfis: 3_600_000, historico: 86_400_000 },
      rateLimit: { max: 120, janelaMs: 60_000 },
      cacheMaxMb: 64,
      trustProxyHops: 1,
      webDist: fileURLToPath(new URL('../../web/dist', import.meta.url)),
    });
  });

  it('lê variáveis em segundos e ignora valores inválidos', () => {
    const c = lerConfig({ PORT: '4000', CACHE_TTL_LISTAS: '30', CACHE_TTL_PERFIS: 'abc' });
    expect(c.port).toBe(4000);
    expect(c.ttl.listas).toBe(30_000);
    expect(c.ttl.perfis).toBe(3_600_000);
  });

  it('aceita USER_AGENT do ambiente e ignora valor vazio', () => {
    expect(lerConfig({ USER_AGENT: 'Meu/1.0' }).userAgent).toBe('Meu/1.0');
    expect(lerConfig({ USER_AGENT: '  ' }).userAgent).toBe(USER_AGENT_PADRAO);
  });

  it('lê CACHE_MAX_MB e usa 64 em valor inválido', () => {
    expect(lerConfig({ CACHE_MAX_MB: '16' }).cacheMaxMb).toBe(16);
    for (const ruim of ['abc', '0', '-5', '1.5', '']) {
      expect(lerConfig({ CACHE_MAX_MB: ruim }).cacheMaxMb).toBe(64);
    }
  });

  it('lê TRUST_PROXY_HOPS e usa 1 em valor inválido', () => {
    expect(lerConfig({ TRUST_PROXY_HOPS: '2' }).trustProxyHops).toBe(2);
    for (const ruim of ['abc', '0', '-1', '1.5', '']) {
      expect(lerConfig({ TRUST_PROXY_HOPS: ruim }).trustProxyHops).toBe(1);
    }
  });

  it('lê WEB_DIST (relativo resolvido a partir do cwd) e ignora valor vazio', () => {
    expect(lerConfig({ WEB_DIST: '/srv/web' }).webDist).toBe('/srv/web');
    expect(lerConfig({ WEB_DIST: 'build/web' }).webDist).toBe(resolve('build/web'));
    expect(lerConfig({ WEB_DIST: ' ' }).webDist).toBe(lerConfig({}).webDist);
  });
});
