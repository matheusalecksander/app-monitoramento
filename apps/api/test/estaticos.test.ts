import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lerConfig } from '../src/config.js';
import { clientesFalsos, appDeTeste } from './rotas/util.js';

const HTML = '<!doctype html><title>Monitor</title><div id="root"></div>';

let pasta: string;
let vazia: string;

beforeAll(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'web-dist-'));
  vazia = await mkdtemp(join(tmpdir(), 'web-vazio-'));
  await mkdir(join(pasta, 'assets'));
  await writeFile(join(pasta, 'index.html'), HTML);
  await writeFile(join(pasta, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  await writeFile(join(pasta, '.env'), 'SEGREDO=1');
  await writeFile(join(pasta, 'assets', 'app-123.js'), 'console.log("oi");');
});

afterAll(async () => {
  await rm(pasta, { recursive: true, force: true });
  await rm(vazia, { recursive: true, force: true });
});

const appComWeb = (webDist: string, rateLimitMax?: number) => {
  const base = lerConfig({ WEB_DIST: webDist });
  const config = rateLimitMax
    ? { ...base, rateLimit: { ...base.rateLimit, max: rateLimitMax } }
    : base;
  return appDeTeste(clientesFalsos().clientes, config);
};

describe('front estático servido pela API', () => {
  it('devolve o index.html em / sem cache', async () => {
    const app = await appComWeb(pasta);
    const r = await app.inject('/');
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toContain('text/html');
    expect(r.headers['cache-control']).toBe('no-cache');
    expect(r.body).toBe(HTML);
  });

  it('devolve o index.html em rotas do front (fallback de SPA)', async () => {
    const app = await appComWeb(pasta);
    for (const url of ['/parlamentar/camara/209787', '/votacoes']) {
      const r = await app.inject(url);
      expect(r.statusCode).toBe(200);
      expect(r.headers['content-type']).toContain('text/html');
      expect(r.headers['cache-control']).toBe('no-cache');
      expect(r.body).toBe(HTML);
    }
  });

  it('serve assets com hash com content-type correto e cache longo', async () => {
    const app = await appComWeb(pasta);
    const r = await app.inject('/assets/app-123.js');
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toMatch(/javascript/);
    expect(r.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  });

  it('serve arquivos da raiz do dist sem cache longo', async () => {
    const app = await appComWeb(pasta);
    const r = await app.inject('/favicon.svg');
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toContain('image/svg+xml');
    expect(r.headers['cache-control']).toBe('no-cache');
  });

  it('responde 404 (não HTML) a arquivo com extensão que não existe', async () => {
    const app = await appComWeb(pasta);
    const r = await app.inject('/assets/nao-existe.js');
    expect(r.statusCode).toBe(404);
    expect(r.headers['content-type']).toContain('application/json');
    expect(r.json().erro.codigo).toBe('nao_encontrado');
  });

  it('não entrega arquivo oculto nem arquivo fora da pasta', async () => {
    const app = await appComWeb(pasta);
    const fora = `/..%2f${basename(vazia)}%2ffora.txt`;
    await writeFile(join(vazia, 'fora.txt'), 'SEGREDO=2');
    for (const url of ['/.env', '/%2eenv', fora, fora.replace('..', '%2e%2e')]) {
      expect((await app.inject(url)).body, url).not.toContain('SEGREDO');
    }
  });

  it('mantém o 404 JSON em /api e em métodos que não são GET', async () => {
    const app = await appComWeb(pasta);
    for (const r of [
      await app.inject('/api/xyz'),
      await app.inject('/api'),
      await app.inject({ method: 'POST', url: '/votacoes' }),
    ]) {
      expect(r.statusCode).toBe(404);
      expect(r.json().erro.codigo).toBe('nao_encontrado');
    }
  });

  it('não serve o front sem a pasta ou sem index.html: / dá o 404 JSON', async () => {
    for (const dir of [join(pasta, 'inexistente'), vazia]) {
      const app = await appComWeb(dir);
      const r = await app.inject('/');
      expect(r.statusCode).toBe(404);
      expect(r.json().erro.codigo).toBe('nao_encontrado');
    }
  });

  it('estáticos e fallback não consomem o rate limit; /api continua limitado', async () => {
    const app = await appComWeb(pasta, 3);
    for (const url of ['/', '/assets/app-123.js', '/favicon.svg', '/votacoes', '/', '/votacoes']) {
      expect((await app.inject(url)).statusCode).toBe(200);
    }
    const statuses = [];
    for (let i = 0; i < 5; i++) statuses.push((await app.inject('/api/xyz')).statusCode);
    expect(statuses).toEqual([404, 404, 404, 429, 429]);
  });
});
