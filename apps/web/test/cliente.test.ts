import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiGet, ErroDaApi, urlDaApi } from '@/api';
import { mockarApi, status } from './util';

afterEach(() => vi.unstubAllGlobals());

describe('cliente da API', () => {
  it('monta a URL sem parâmetros vazios', () => {
    expect(urlDaApi('/api/votacoes', { casa: undefined, limite: 5, q: '' })).toBe(
      '/api/votacoes?limite=5',
    );
  });

  it('usa VITE_API_URL como base quando definida', () => {
    vi.stubEnv('VITE_API_URL', 'https://api.exemplo.test/');
    expect(urlDaApi('/api/agenda')).toBe('https://api.exemplo.test/api/agenda');
    vi.unstubAllEnvs();
  });

  it('erro da API vira ErroDaApi com a mensagem amigável', async () => {
    mockarApi({
      '/api/x': status(404, {
        erro: { codigo: 'nao_encontrado', mensagem: 'Não encontramos isso.', fonte: 'api' },
      }),
    });
    const erro = (await apiGet('/api/x').catch((e) => e)) as ErroDaApi;
    expect(erro).toBeInstanceOf(ErroDaApi);
    expect(erro).toMatchObject({
      status: 404,
      codigo: 'nao_encontrado',
      fonte: 'api',
      definitivo: true,
    });
    expect(erro.message).toBe('Não encontramos isso.');
  });

  it('falha de rede vira ErroDaApi "rede"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('boom')));
    const erro = await apiGet('/api/x').catch((e) => e);
    expect(erro).toMatchObject({ status: 0, codigo: 'rede', definitivo: false });
  });
});
