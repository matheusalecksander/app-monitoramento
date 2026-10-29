import { describe, expect, it, vi } from 'vitest';
import { lerConfig } from '../../src/config.js';
import { appDeTeste, clientesFalsos, parlamentar } from './util.js';

describe('rate limit', () => {
  it('responde 429 no formato padrão ao passar do limite, sem limitar o /api/health', async () => {
    const { clientes } = clientesFalsos({
      listarDeputados: vi.fn(async () => [parlamentar('camara', '1', 'Ana')]),
    });
    const config = { ...lerConfig({}), rateLimit: { max: 2, janelaMs: 60_000 } };
    const app = await appDeTeste(clientes, config);
    const url = '/api/parlamentares?casa=camara';
    expect((await app.inject({ method: 'GET', url })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url })).statusCode).toBe(200);
    const r = await app.inject({ method: 'GET', url });
    expect(r.statusCode).toBe(429);
    expect(r.json().erro).toMatchObject({ codigo: 'limite_excedido', fonte: 'api' });
    expect((await app.inject({ method: 'GET', url: '/api/health' })).statusCode).toBe(200);
    await app.close();
  });
});

describe('CORS', () => {
  it('responde ao preflight', async () => {
    const app = await appDeTeste(clientesFalsos().clientes);
    const r = await app.inject({
      method: 'OPTIONS',
      url: '/api/parlamentares',
      headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'GET' },
    });
    expect(r.statusCode).toBe(204);
    expect(r.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    await app.close();
  });
});
