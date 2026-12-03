import { describe, expect, it, vi } from 'vitest';
import { ClienteHttp } from '../../src/http/cliente-http.js';
import { ErroFonte } from '../../src/http/erros.js';

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });

function criar(fetchImpl: typeof fetch, extra: Record<string, unknown> = {}) {
  const dormir = vi.fn(async (_ms: number) => {});
  const cliente = new ClienteHttp({
    fonte: 'Fonte Teste',
    baseUrl: 'https://exemplo.test/api',
    userAgent: 'teste-agent/1.0',
    fetchImpl,
    dormir,
    ...extra,
  });
  return { cliente, dormir };
}

describe('ClienteHttp', () => {
  it('envia User-Agent, Accept e query, ignorando valores vazios', async () => {
    const fetchImpl = vi.fn(async () => json({ ok: true }));
    const { cliente } = criar(fetchImpl as unknown as typeof fetch);
    await cliente.getJson('/itens', { query: { a: 1, b: undefined, c: '', d: ['x', 'y'] } });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://exemplo.test/api/itens?a=1&d=x%2Cy');
    const h = init.headers as Record<string, string>;
    expect(h['User-Agent']).toBe('teste-agent/1.0');
    expect(h.Accept).toBe('application/json');
  });

  it('repete em 5xx com backoff exponencial e depois tem sucesso', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(json({}, 503))
      .mockResolvedValueOnce(json({}, 500))
      .mockResolvedValueOnce(json({ ok: 1 }));
    const { cliente, dormir } = criar(fetchImpl, { backoffBaseMs: 100 });
    await expect(cliente.getJson('/x')).resolves.toEqual({ ok: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(dormir.mock.calls.map((c) => c[0])).toEqual([100, 200]);
  });

  it('desiste após 3 tentativas em 5xx com ErroFonte FONTE_INDISPONIVEL', async () => {
    const fetchImpl = vi.fn(async () => json({}, 502));
    const { cliente } = criar(fetchImpl as unknown as typeof fetch);
    const erro = (await cliente.getJson('/x').catch((e) => e)) as ErroFonte;
    expect(erro).toBeInstanceOf(ErroFonte);
    expect(erro).toMatchObject({
      codigo: 'FONTE_INDISPONIVEL',
      fonte: 'Fonte Teste',
      statusFonte: 502,
    });
    expect(erro.statusHttp).toBe(502);
    expect(erro.paraResposta().erro.fonte).toBe('Fonte Teste');
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('repete em erro de rede', async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(json({ ok: 1 }));
    const { cliente } = criar(fetchImpl);
    await expect(cliente.getJson('/x')).resolves.toEqual({ ok: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('erro de rede persistente vira FONTE_SEM_CONEXAO', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    const { cliente } = criar(fetchImpl as unknown as typeof fetch);
    await expect(cliente.getJson('/x')).rejects.toMatchObject({ codigo: 'FONTE_SEM_CONEXAO' });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('não repete em 4xx', async () => {
    const f400 = vi.fn(async () => json({}, 400));
    await expect(
      criar(f400 as unknown as typeof fetch).cliente.getJson('/x'),
    ).rejects.toMatchObject({
      codigo: 'FONTE_REQUISICAO_INVALIDA',
    });
    expect(f400).toHaveBeenCalledTimes(1);

    const f404 = vi.fn(async () => json({}, 404));
    await expect(
      criar(f404 as unknown as typeof fetch).cliente.getJson('/x'),
    ).rejects.toMatchObject({
      codigo: 'FONTE_NAO_ENCONTRADO',
      statusFonte: 404,
    });
    expect(f404).toHaveBeenCalledTimes(1);
  });

  it('aborta por timeout e repete; ao fim lança FONTE_TIMEOUT', async () => {
    const fetchImpl = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_res, rej) => {
          init.signal?.addEventListener('abort', () =>
            rej(new DOMException('abortado', 'AbortError')),
          );
        }),
    );
    const { cliente } = criar(fetchImpl as unknown as typeof fetch, { timeoutMs: 20 });
    await expect(cliente.getJson('/lento')).rejects.toMatchObject({ codigo: 'FONTE_TIMEOUT' });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('usa timeout padrão de 10 s', async () => {
    vi.useFakeTimers();
    try {
      const fetchImpl = vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise<Response>((_res, rej) => {
            init.signal?.addEventListener('abort', () => rej(new Error('abortado')));
          }),
      );
      const { cliente } = criar(fetchImpl as unknown as typeof fetch, { tentativas: 1 });
      const p = cliente.getJson('/lento').catch((e) => e);
      await vi.advanceTimersByTimeAsync(9_999);
      expect(fetchImpl.mock.calls[0]![1].signal!.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(2);
      expect(((await p) as ErroFonte).codigo).toBe('FONTE_TIMEOUT');
    } finally {
      vi.useRealTimers();
    }
  });

  it('resposta que não é JSON vira FONTE_RESPOSTA_INVALIDA sem repetir', async () => {
    const fetchImpl = vi.fn(async () => new Response('<html>', { status: 200 }));
    const { cliente } = criar(fetchImpl as unknown as typeof fetch);
    await expect(cliente.getJson('/x')).rejects.toMatchObject({
      codigo: 'FONTE_RESPOSTA_INVALIDA',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('getTexto devolve o corpo bruto', async () => {
    const fetchImpl = vi.fn(async () => new Response('<a/>', { status: 200 }));
    const { cliente } = criar(fetchImpl as unknown as typeof fetch);
    await expect(cliente.getTexto('/x', { headers: { Accept: 'application/xml' } })).resolves.toBe(
      '<a/>',
    );
  });

  describe('cache', () => {
    it('serve a segunda chamada do cache', async () => {
      const fetchImpl = vi.fn(async () => json({ n: 1 }));
      const { cliente } = criar(fetchImpl as unknown as typeof fetch);
      await cliente.getJson('/x');
      await cliente.getJson('/x');
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      await cliente.getJson('/x', { query: { p: 2 } });
      expect(fetchImpl).toHaveBeenCalledTimes(2);
    });

    it('expira após o TTL', async () => {
      const fetchImpl = vi.fn(async () => json({ n: 1 }));
      const { cliente } = criar(fetchImpl as unknown as typeof fetch);
      await cliente.getJson('/x', { ttlMs: 30 });
      await cliente.getJson('/x', { ttlMs: 30 });
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      await new Promise((r) => setTimeout(r, 60));
      await cliente.getJson('/x', { ttlMs: 30 });
      expect(fetchImpl).toHaveBeenCalledTimes(2);
    });

    it('ttlMs 0 desliga o cache e erros não são guardados', async () => {
      const fetchImpl = vi
        .fn()
        .mockResolvedValueOnce(json({}, 400))
        .mockImplementation(async () => json({ ok: 1 }));
      const { cliente } = criar(fetchImpl);
      await expect(cliente.getJson('/x')).rejects.toBeInstanceOf(ErroFonte);
      await cliente.getJson('/x');
      await cliente.getJson('/y', { ttlMs: 0 });
      await cliente.getJson('/y', { ttlMs: 0 });
      expect(fetchImpl).toHaveBeenCalledTimes(4);
    });

    it('junta pedidos idênticos em andamento', async () => {
      const fetchImpl = vi.fn(async () => json({ n: 1 }));
      const { cliente } = criar(fetchImpl as unknown as typeof fetch);
      await Promise.all([cliente.getJson('/x'), cliente.getJson('/x')]);
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    });
  });

  it('limita a 5 requisições concorrentes por cliente', async () => {
    let ativas = 0;
    let pico = 0;
    const fetchImpl = vi.fn(async () => {
      ativas++;
      pico = Math.max(pico, ativas);
      await new Promise((r) => setTimeout(r, 10));
      ativas--;
      return json({ ok: 1 });
    });
    const { cliente } = criar(fetchImpl as unknown as typeof fetch);
    await Promise.all(Array.from({ length: 20 }, (_, i) => cliente.getJson(`/x/${i}`)));
    expect(fetchImpl).toHaveBeenCalledTimes(20);
    expect(pico).toBe(5);
  });

  it('aceita URL absoluta (links rel=next)', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({}));
    const { cliente } = criar(fetchImpl as unknown as typeof fetch);
    await cliente.getJson('https://outro.test/a?pagina=2');
    expect(fetchImpl.mock.calls[0]![0]).toBe('https://outro.test/a?pagina=2');
  });

  describe('teto de memória do cache', () => {
    const corpo = (n: number) => ({ texto: 'x'.repeat(n) });

    it('descarta as entradas mais antigas quando o total passa de maxBytesCache', async () => {
      const fetchImpl = vi.fn(async () => json(corpo(400)));
      const { cliente } = criar(fetchImpl as unknown as typeof fetch, { maxBytesCache: 1000 });
      await cliente.getJson('/a');
      await cliente.getJson('/b');
      await cliente.getJson('/c'); // ~420 bytes cada: a mais antiga (/a) sai
      expect(fetchImpl).toHaveBeenCalledTimes(3);
      await cliente.getJson('/c');
      await cliente.getJson('/b');
      expect(fetchImpl).toHaveBeenCalledTimes(3);
      await cliente.getJson('/a');
      expect(fetchImpl).toHaveBeenCalledTimes(4);
    });

    it('não guarda resposta maior que o teto, mas a requisição funciona', async () => {
      const fetchImpl = vi.fn(async () => json(corpo(2000)));
      const { cliente } = criar(fetchImpl as unknown as typeof fetch, { maxBytesCache: 1000 });
      await expect(cliente.getJson('/grande')).resolves.toEqual(corpo(2000));
      await expect(cliente.getJson('/grande')).resolves.toEqual(corpo(2000));
      expect(fetchImpl).toHaveBeenCalledTimes(2);
    });

    it('conta o tamanho de respostas em texto', async () => {
      const fetchImpl = vi.fn(async () => new Response('y'.repeat(600)));
      const { cliente } = criar(fetchImpl as unknown as typeof fetch, { maxBytesCache: 1000 });
      await cliente.getTexto('/a');
      await cliente.getTexto('/b');
      await cliente.getTexto('/a');
      expect(fetchImpl).toHaveBeenCalledTimes(3);
    });
  });
});
