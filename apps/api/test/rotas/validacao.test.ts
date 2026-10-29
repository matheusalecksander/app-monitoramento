import { afterAll, describe, expect, it } from 'vitest';
import { appDeTeste, clientesFalsos } from './util.js';

const { clientes } = clientesFalsos();
const appPromessa = appDeTeste(clientes);
afterAll(async () => (await appPromessa).close());

const get = async (url: string) => (await appPromessa).inject({ method: 'GET', url });

describe('validação de parâmetros (400)', () => {
  const casos: Array<[string, string, RegExp]> = [
    ['casa inválida na query', '/api/parlamentares?casa=congresso', /"casa"/],
    ['casa inválida no caminho', '/api/parlamentares/xyz/1', /"casa"/],
    ['uf inválida', '/api/parlamentares?uf=MINAS', /"uf"/],
    ['id não numérico', '/api/parlamentares/camara/abc', /"id"/],
    ['id de votação do Senado fora do formato', '/api/votacoes/senado/123', /123-45/],
    ['data fora do formato', '/api/votacoes?inicio=29/10/2026', /AAAA-MM-DD/],
    ['data inexistente', '/api/agenda?inicio=2026-02-30', /data válida/],
    [
      'início depois do fim',
      '/api/proposicoes?inicio=2026-10-10&fim=2026-10-01',
      /não pode ser depois/,
    ],
    ['período maior que 1 ano', '/api/agenda?inicio=2025-01-01&fim=2026-10-01', /365 dias/],
    ['limite acima do máximo', '/api/votacoes?limite=51', /no máximo 50/],
    ['limite não numérico', '/api/votacoes?limite=muitos', /"limite"/],
    ['tipo inválido', '/api/proposicoes?tipo=PL,1', /"tipo"/],
    [
      'votos da Câmara com mais de 90 dias',
      '/api/parlamentares/camara/1/votos?inicio=2026-01-01&fim=2026-10-01',
      /90 dias/,
    ],
  ];

  it.each(casos)('%s', async (_nome, url, mensagem) => {
    const r = await get(url);
    expect(r.statusCode).toBe(400);
    const { erro } = r.json();
    expect(erro.codigo).toBe('parametro_invalido');
    expect(erro.fonte).toBe('api');
    expect(erro.mensagem).toMatch(mensagem);
  });

  it('rota inexistente devolve 404 no formato padrão', async () => {
    const r = await get('/api/nada');
    expect(r.statusCode).toBe(404);
    expect(r.json().erro).toMatchObject({ codigo: 'nao_encontrado', fonte: 'api' });
  });
});
