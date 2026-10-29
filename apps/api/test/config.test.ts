import { describe, expect, it } from 'vitest';
import { lerConfig } from '../src/config.js';

describe('lerConfig', () => {
  it('usa padrões de 10 min, 1 h e 24 h', () => {
    expect(lerConfig({})).toEqual({
      userAgent: 'MonitorDoCongresso/0.1 (+https://github.com/PLACEHOLDER)',
      port: 3333,
      ttl: { listas: 600_000, perfis: 3_600_000, historico: 86_400_000 },
      rateLimit: { max: 120, janelaMs: 60_000 },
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
    expect(lerConfig({ USER_AGENT: '  ' }).userAgent).toContain('PLACEHOLDER');
  });
});
