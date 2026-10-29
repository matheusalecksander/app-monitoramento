import { afterAll, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { ErroFonte } from '../src/http/erros.js';

describe('GET /api/health', () => {
  it('responde ok', async () => {
    const app = await criarApp();
    const r = await app.inject({ method: 'GET', url: '/api/health' });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ status: 'ok' });
    await app.close();
  });
});

describe('tratamento de ErroFonte', () => {
  const apps: Array<Awaited<ReturnType<typeof criarApp>>> = [];
  afterAll(() => Promise.all(apps.map((a) => a.close())));

  it('responde 502 com o corpo padrão em português', async () => {
    const app = await criarApp();
    apps.push(app);
    app.get('/falha', async () => {
      throw new ErroFonte('FONTE_TIMEOUT', 'Câmara dos Deputados');
    });
    const r = await app.inject({ method: 'GET', url: '/falha' });
    expect(r.statusCode).toBe(502);
    expect(r.json()).toEqual({
      erro: {
        codigo: 'FONTE_TIMEOUT',
        mensagem:
          'Câmara dos Deputados demorou demais para responder. Tente novamente em instantes.',
        fonte: 'Câmara dos Deputados',
      },
    });
  });
});
