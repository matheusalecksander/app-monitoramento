import { describe, expect, it, vi } from 'vitest';
import type { Votacao } from '../../src/dominio/tipos.js';
import {
  appDeTeste,
  clientesFalsos,
  erroFonte,
  orientacoesCamara,
  votacoesCamara,
  votacoesSenado,
  votosCamara,
  votosSenado,
} from './util.js';

describe('GET /api/votacoes', () => {
  it('Câmara: enriquece com placar e nominal a partir dos votos de cada votação', async () => {
    const lista = votacoesCamara();
    const votos = votosCamara();
    const { clientes, camara } = clientesFalsos({
      listarVotacoes: vi.fn(async () => lista),
      // só a primeira é nominal; as outras são simbólicas
      listarVotos: vi.fn(async (id: string) => (id === lista[0]!.id ? votos : [])),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/votacoes?casa=camara' });
    expect(r.statusCode).toBe(200);
    const { itens, avisos } = r.json() as { itens: Votacao[]; avisos: unknown[] };
    expect(avisos).toEqual([]);
    expect(itens).toHaveLength(lista.length);
    const nominal = itens.find((v) => v.id === lista[0]!.id)!;
    expect(nominal).toMatchObject({
      nominal: true,
      placar: { sim: 3, nao: 1, abstencao: 0, outros: 1 },
    });
    const simbolicas = itens.filter((v) => v.id !== lista[0]!.id);
    expect(simbolicas.every((v) => !v.nominal && v.placar.sim === 0)).toBe(true);
    // período padrão: últimos 7 dias, só no Plenário
    expect(camara.listarVotacoes).toHaveBeenCalledWith({
      dataInicio: '2026-10-22',
      dataFim: '2026-10-29',
      idOrgao: 180,
    });
    await app.close();
  });

  it('enriquece só as primeiras `limite` votações, mais recentes primeiro', async () => {
    const lista = Array.from({ length: 30 }, (_, i) => ({
      ...votacoesCamara()[0]!,
      id: `v-${i}`,
      data: `2026-10-${String(1 + i).padStart(2, '0')}T10:00:00`,
    }));
    const { clientes, camara } = clientesFalsos({
      listarVotacoes: vi.fn(async () => lista),
      listarVotos: vi.fn(async () => votosCamara()),
    });
    const app = await appDeTeste(clientes);
    const padrao = await app.inject({ method: 'GET', url: '/api/votacoes?casa=camara' });
    expect(padrao.json().itens).toHaveLength(20);
    expect(padrao.json().itens[0].id).toBe('v-29');
    expect(camara.listarVotos).toHaveBeenCalledTimes(20);
    camara.listarVotos.mockClear();
    const r = await app.inject({ method: 'GET', url: '/api/votacoes?casa=camara&limite=3' });
    expect(r.json().itens.map((v: Votacao) => v.id)).toEqual(['v-29', 'v-28', 'v-27']);
    expect(camara.listarVotos).toHaveBeenCalledTimes(3);
    await app.close();
  });

  it('junta as duas Casas, a mais recente primeiro, respeitando o limite', async () => {
    const camaraLista = votacoesCamara(); // setembro/2025
    const senadoLista = votacoesSenado(); // 2026
    const { clientes } = clientesFalsos(
      {
        listarVotacoes: vi.fn(async () => camaraLista),
        listarVotos: vi.fn(async () => votosCamara()),
      },
      { listarVotacoes: vi.fn(async () => senadoLista) },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/votacoes?limite=5' });
    const itens = r.json().itens as Votacao[];
    expect(itens).toHaveLength(5);
    expect(itens.slice(0, 4).every((v) => v.casa === 'senado')).toBe(true);
    const datas = itens.map((v) => v.data ?? '');
    expect([...datas].sort().reverse()).toEqual(datas);
    await app.close();
  });

  it('falha de uma Casa vira aviso; falha das duas vira 502', async () => {
    const senadoOk = vi.fn(async () => votacoesSenado());
    const falha = (casa: 'camara' | 'senado') =>
      vi.fn(async () => Promise.reject(erroFonte(casa, 'FONTE_INDISPONIVEL')));
    const parcial = clientesFalsos(
      { listarVotacoes: falha('camara') },
      { listarVotacoes: senadoOk },
    );
    const app1 = await appDeTeste(parcial.clientes);
    const r1 = await app1.inject({ method: 'GET', url: '/api/votacoes' });
    expect(r1.statusCode).toBe(200);
    expect(r1.json().avisos).toEqual([expect.objectContaining({ casa: 'camara' })]);
    expect(r1.json().itens.length).toBeGreaterThan(0);
    await app1.close();

    const total = clientesFalsos(
      { listarVotacoes: falha('camara') },
      { listarVotacoes: falha('senado') },
    );
    const app2 = await appDeTeste(total.clientes);
    const r2 = await app2.inject({ method: 'GET', url: '/api/votacoes' });
    expect(r2.statusCode).toBe(502);
    expect(r2.json().erro.fonte).toContain('Senado Federal');
    await app2.close();
  });

  it('se os votos de uma votação da Câmara falham, mantém a votação e avisa', async () => {
    const lista = votacoesCamara();
    const { clientes } = clientesFalsos({
      listarVotacoes: vi.fn(async () => lista),
      listarVotos: vi.fn(async (id: string) =>
        id === lista[1]!.id ? Promise.reject(erroFonte('camara', 'FONTE_TIMEOUT')) : votosCamara(),
      ),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/votacoes?casa=camara' });
    expect(r.statusCode).toBe(200);
    expect(r.json().itens).toHaveLength(lista.length);
    expect(r.json().avisos).toHaveLength(1);
    await app.close();
  });
});

describe('GET /api/votacoes/:casa/:id', () => {
  it('Câmara nominal: votos, orientações e placar', async () => {
    const [votacao] = votacoesCamara();
    const votos = votosCamara();
    const { clientes } = clientesFalsos({
      obterVotacao: vi.fn(async () => ({ ...votacao!, nominal: true })),
      listarVotos: vi.fn(async () => votos),
      listarOrientacoes: vi.fn(async () => orientacoesCamara()),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/votacoes/camara/2519886-7' });
    expect(r.statusCode).toBe(200);
    const c = r.json();
    expect(c).toMatchObject({ tipoVotacao: 'nominal', mensagem: null, nominal: true });
    expect(c.votos).toHaveLength(5);
    expect(c.votos[0]).toHaveProperty('votoExplicado');
    expect(c.orientacoes).toHaveLength(11);
    expect(c.placar).toEqual({ sim: 3, nao: 1, abstencao: 0, outros: 1 });
    await app.close();
  });

  it('Câmara simbólica: sem votos e com a mensagem explícita', async () => {
    const [votacao] = votacoesCamara();
    const { clientes } = clientesFalsos({
      obterVotacao: vi.fn(async () => votacao!),
      listarVotos: vi.fn(async () => []),
      listarOrientacoes: vi.fn(async () => []),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/votacoes/camara/2519886-7' });
    expect(r.json()).toMatchObject({
      tipoVotacao: 'simbolica',
      nominal: false,
      votos: [],
      mensagem: 'Votação simbólica: não há registro de como cada parlamentar votou.',
    });
    await app.close();
  });

  it('Senado: distingue votação nominal de secreta', async () => {
    const lista = votacoesSenado();
    const nominalIdx = 0;
    const secretaIdx = lista.findIndex((v) => !v.nominal);
    expect(secretaIdx).toBeGreaterThan(-1);
    const obterVotacao = vi.fn(async (id: string) => {
      const i = lista.findIndex((v) => v.id === id);
      return { votacao: lista[i]!, votos: votosSenado(i) };
    });
    const { clientes } = clientesFalsos({}, { obterVotacao });
    const app = await appDeTeste(clientes);

    const nominal = await app.inject({
      method: 'GET',
      url: `/api/votacoes/senado/${lista[nominalIdx]!.id}`,
    });
    expect(nominal.json()).toMatchObject({ tipoVotacao: 'nominal', mensagem: null });
    expect(nominal.json().votos.length).toBeGreaterThan(0);
    expect(nominal.json().orientacoes).toEqual([]);

    const secreta = await app.inject({
      method: 'GET',
      url: `/api/votacoes/senado/${lista[secretaIdx]!.id}`,
    });
    expect(secreta.json()).toMatchObject({
      tipoVotacao: 'secreta',
      votos: [],
      mensagem: expect.stringContaining('secreta'),
    });
    expect(secreta.json().placar.sim).toBe(53);
    await app.close();
  });

  it('id inexistente devolve 404 (Câmara por erro da fonte, Senado por resultado nulo)', async () => {
    const { clientes } = clientesFalsos(
      {
        obterVotacao: vi.fn(async () =>
          Promise.reject(erroFonte('camara', 'FONTE_NAO_ENCONTRADO')),
        ),
        listarVotos: vi.fn(async () => []),
        listarOrientacoes: vi.fn(async () => []),
      },
      { obterVotacao: vi.fn(async () => null) },
    );
    const app = await appDeTeste(clientes);
    for (const url of ['/api/votacoes/camara/0-0', '/api/votacoes/senado/1-2']) {
      const r = await app.inject({ method: 'GET', url });
      expect(r.statusCode).toBe(404);
      expect(r.json().erro).toMatchObject({ codigo: 'nao_encontrado', fonte: 'api' });
    }
    await app.close();
  });
});
