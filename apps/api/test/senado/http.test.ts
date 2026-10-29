import { describe, expect, it, vi } from 'vitest';
import {
  BASE_URL_SENADO,
  criarClienteSenadoHttp,
  criarObterJsonSenado,
} from '../../src/clients/senado/index.js';
import type { ClienteHttp } from '../../src/http/cliente-http.js';
import { USER_AGENT_PADRAO } from '../../src/http/user-agent.js';

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });

function fetchFalso(corpo: unknown = { ok: true }) {
  return vi.fn<typeof fetch>(async () => json(corpo));
}

const ttls = { listas: 1_000, perfis: 2_000, historico: 3_000 };

describe('criarObterJsonSenado', () => {
  it('chama a base do Senado com caminho e query, User-Agent do projeto e Accept JSON', async () => {
    const fetchImpl = fetchFalso();
    const obter = criarObterJsonSenado({ httpOpcoes: { fetchImpl } });
    await expect(obter('/votacao?dataInicio=2026-10-01&dataFim=2026-10-28')).resolves.toEqual({
      ok: true,
    });
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(`${BASE_URL_SENADO}/votacao?dataInicio=2026-10-01&dataFim=2026-10-28`);
    const h = init!.headers as Record<string, string>;
    expect(h['User-Agent']).toBe(USER_AGENT_PADRAO);
    expect(h.Accept).toBe('application/json');
  });

  it('traduz o ttl simbólico para ms em cada chamada', async () => {
    const getJson = vi.fn(async () => ({}));
    const http = { getJson } as unknown as ClienteHttp;
    const obter = criarObterJsonSenado({ ttl: ttls, http });
    await obter('/a', { ttl: 'listas' });
    await obter('/b', { ttl: 'perfis' });
    await obter('/c', { ttl: 'historico' });
    await obter('/d');
    expect(getJson.mock.calls).toEqual([
      ['/a', { ttlMs: 1_000 }],
      ['/b', { ttlMs: 2_000 }],
      ['/c', { ttlMs: 3_000 }],
      ['/d', { ttlMs: 1_000 }],
    ]);
  });

  it('usa os TTLs padrão de 10 min, 1 h e 24 h', async () => {
    const getJson = vi.fn(async () => ({}));
    const obter = criarObterJsonSenado({ http: { getJson } as unknown as ClienteHttp });
    await obter('/a', { ttl: 'listas' });
    await obter('/b', { ttl: 'perfis' });
    await obter('/c', { ttl: 'historico' });
    expect(getJson.mock.calls.map((c) => (c as unknown[])[1])).toEqual([
      { ttlMs: 600_000 },
      { ttlMs: 3_600_000 },
      { ttlMs: 86_400_000 },
    ]);
  });

  it('erro da fonte indica o Senado Federal', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({}, 400));
    const obter = criarObterJsonSenado({ httpOpcoes: { fetchImpl } });
    await expect(obter('/plenario/agenda/mes/202610')).rejects.toMatchObject({
      fonte: 'Senado Federal',
    });
  });
});

describe('criarClienteSenadoHttp', () => {
  it('monta o cliente do Senado sobre o transporte HTTP', async () => {
    const fetchImpl = fetchFalso({
      ListaParlamentarEmExercicio: { Parlamentares: null },
    });
    const c = criarClienteSenadoHttp({ httpOpcoes: { fetchImpl } });
    await expect(c.listarSenadores()).resolves.toEqual([]);
    expect(fetchImpl.mock.calls[0]![0]).toBe(`${BASE_URL_SENADO}/senador/lista/atual`);
  });
});
