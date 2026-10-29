import { describe, expect, it, vi } from 'vitest';
import { METODOLOGIA_PRESENCA_SENADO } from '../../src/clients/senado/presenca.js';
import {
  appDeTeste,
  clientesFalsos,
  erroFonte,
  eventosCamara,
  parlamentar,
  votacoesCamara,
  votacoesSenado,
  votosCamara,
  votosSenado,
} from './util.js';
import type { Evento } from '../../src/dominio/tipos.js';

const evento = (id: string, tipo: string, inicio: string, situacao = 'Encerrada'): Evento => ({
  ...eventosCamara()[0]!,
  id,
  tipo,
  inicio,
  situacao,
});

describe('GET /api/parlamentares', () => {
  it('junta as duas Casas, ordena por nome e repassa os filtros', async () => {
    const { clientes, camara, senado } = clientesFalsos(
      {
        listarDeputados: vi.fn(async () => [
          parlamentar('camara', '1', 'Zeca'),
          parlamentar('camara', '2', 'Ana'),
        ]),
      },
      { listarSenadores: vi.fn(async () => [parlamentar('senado', '9', 'Álvaro')]) },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({
      method: 'GET',
      url: '/api/parlamentares?nome=a&uf=mg&partido=PT',
    });
    expect(r.statusCode).toBe(200);
    const corpo = r.json();
    expect(corpo.itens.map((p: { nome: string }) => p.nome)).toEqual(['Álvaro', 'Ana', 'Zeca']);
    expect(corpo.avisos).toEqual([]);
    expect(camara.listarDeputados).toHaveBeenCalledWith({
      nome: 'a',
      siglaUf: 'MG',
      siglaPartido: 'PT',
    });
    expect(senado.listarSenadores).toHaveBeenCalledWith({ nome: 'a', uf: 'MG', partido: 'PT' });
    await app.close();
  });

  it('com casa, consulta só aquela Casa', async () => {
    const { clientes, camara } = clientesFalsos({
      listarDeputados: vi.fn(async () => [parlamentar('camara', '1', 'Ana')]),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares?casa=camara' });
    expect(r.json().itens).toHaveLength(1);
    expect(camara.listarDeputados).toHaveBeenCalledOnce();
    await app.close();
  });

  it('falha parcial: devolve a outra Casa mais avisos', async () => {
    const { clientes } = clientesFalsos(
      { listarDeputados: vi.fn(async () => [parlamentar('camara', '1', 'Ana')]) },
      { listarSenadores: vi.fn(async () => Promise.reject(erroFonte('senado', 'FONTE_TIMEOUT'))) },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares' });
    expect(r.statusCode).toBe(200);
    const corpo = r.json();
    expect(corpo.itens).toHaveLength(1);
    expect(corpo.avisos).toEqual([
      {
        casa: 'senado',
        fonte: 'Senado Federal',
        mensagem: expect.stringContaining('Senado Federal'),
      },
    ]);
    await app.close();
  });

  it('falha total: 502 com mensagem em português', async () => {
    const { clientes } = clientesFalsos(
      {
        listarDeputados: vi.fn(async () =>
          Promise.reject(erroFonte('camara', 'FONTE_INDISPONIVEL')),
        ),
      },
      { listarSenadores: vi.fn(async () => Promise.reject(new Error('quebrou'))) },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares' });
    expect(r.statusCode).toBe(502);
    expect(r.json().erro).toMatchObject({
      codigo: 'FONTE_INDISPONIVEL',
      mensagem: expect.stringContaining('nem o Senado'),
    });
    await app.close();
  });

  it('com casa definida e falha, responde 502 em vez de aviso', async () => {
    const { clientes } = clientesFalsos({
      listarDeputados: vi.fn(async () => Promise.reject(erroFonte('camara', 'FONTE_TIMEOUT'))),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares?casa=camara' });
    expect(r.statusCode).toBe(502);
    expect(r.json().erro.codigo).toBe('FONTE_TIMEOUT');
    await app.close();
  });
});

describe('GET /api/parlamentares/:casa/:id', () => {
  it('devolve o parlamentar', async () => {
    const { clientes, camara } = clientesFalsos({
      obterDeputado: vi.fn(async () => parlamentar('camara', '5', 'Ana')),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares/camara/5' });
    expect(r.statusCode).toBe(200);
    expect(r.json().nome).toBe('Ana');
    expect(camara.obterDeputado).toHaveBeenCalledWith('5');
    await app.close();
  });

  it.each(['camara', 'senado'] as const)('id inexistente na %s devolve 404', async (casa) => {
    const naoAchou = vi.fn(async () => Promise.reject(erroFonte(casa, 'FONTE_NAO_ENCONTRADO')));
    const { clientes } = clientesFalsos({ obterDeputado: naoAchou }, { obterSenador: naoAchou });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: `/api/parlamentares/${casa}/999999` });
    expect(r.statusCode).toBe(404);
    expect(r.json().erro).toMatchObject({ codigo: 'nao_encontrado', fonte: 'api' });
    expect(r.json().erro.mensagem).toContain('999999');
    await app.close();
  });
});

describe('GET /api/parlamentares/:casa/:id/presenca', () => {
  it('Câmara: cruza as sessões deliberativas do Plenário com os eventos do deputado', async () => {
    const plenario = [
      evento('1', 'Sessão Deliberativa', '2026-10-13T13:55'),
      evento('2', 'Sessão Deliberativa', '2026-10-14T13:55'),
      evento('3', 'Sessão Deliberativa', '2026-10-15T10:00'),
      evento('4', 'Sessão Deliberativa', '2026-10-16T10:00', 'Cancelada'),
      evento('5', 'Sessão Não Deliberativa Solene', '2026-10-17T10:00'),
    ];
    const doDeputado = [
      evento('2', 'Sessão Deliberativa', '2026-10-14T13:55'),
      evento('1', 'Sessão Deliberativa', '2026-10-13T13:55'),
      evento('5', 'Sessão Não Deliberativa Solene', '2026-10-17T10:00'),
      evento('77', 'Audiência Pública', '2026-10-14T09:00'),
    ];
    const { clientes, camara } = clientesFalsos({
      obterDeputado: vi.fn(async () => parlamentar('camara', '7', 'Ana')),
      listarEventos: vi.fn(async () => plenario),
      listarEventosDoDeputado: vi.fn(async () => doDeputado),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares/camara/7/presenca' });
    expect(r.statusCode).toBe(200);
    const c = r.json();
    expect(c).toMatchObject({
      casa: 'camara',
      periodo: { inicio: '2026-09-29', fim: '2026-10-29' },
      sessoesNoPeriodo: 3,
      presencas: 2,
      ausencias: 1,
      percentual: 66.7,
    });
    expect(c.eventos.map((e: Evento) => e.id)).toEqual(['1', '2']);
    expect(c.metodologia).toMatch(/sessões deliberativas do Plenário/);
    expect(camara.listarEventos).toHaveBeenCalledWith({
      dataInicio: '2026-09-29',
      dataFim: '2026-10-29',
      idOrgao: 180,
    });
    await app.close();
  });

  it('Câmara: percentual nulo quando não há sessões no período', async () => {
    const { clientes } = clientesFalsos({
      obterDeputado: vi.fn(async () => parlamentar('camara', '7', 'Ana')),
      listarEventos: vi.fn(async () => []),
      listarEventosDoDeputado: vi.fn(async () => []),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({
      method: 'GET',
      url: '/api/parlamentares/camara/7/presenca?inicio=2026-10-01&fim=2026-10-05',
    });
    expect(r.json()).toMatchObject({ sessoesNoPeriodo: 0, presencas: 0, percentual: null });
    await app.close();
  });

  it('Câmara: deputado inexistente devolve 404', async () => {
    const { clientes } = clientesFalsos({
      obterDeputado: vi.fn(async () => Promise.reject(erroFonte('camara', 'FONTE_NAO_ENCONTRADO'))),
      listarEventos: vi.fn(async () => []),
      listarEventosDoDeputado: vi.fn(async () => []),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares/camara/1/presenca' });
    expect(r.statusCode).toBe(404);
    await app.close();
  });

  it('Câmara: usa o id do Plenário padrão se a consulta de órgãos falhar', async () => {
    const { clientes, camara } = clientesFalsos({
      listarOrgaos: vi.fn(async () => Promise.reject(erroFonte('camara', 'FONTE_TIMEOUT'))),
      obterDeputado: vi.fn(async () => parlamentar('camara', '7', 'Ana')),
      listarEventos: vi.fn(async () => []),
      listarEventosDoDeputado: vi.fn(async () => []),
    });
    const app = await appDeTeste(clientes);
    await app.inject({ method: 'GET', url: '/api/parlamentares/camara/7/presenca' });
    expect(camara.listarEventos).toHaveBeenCalledWith(expect.objectContaining({ idOrgao: 180 }));
    await app.close();
  });

  it('Senado: usa o cálculo pronto do cliente', async () => {
    const pronto = {
      sessoesNoPeriodo: 4,
      presencas: 3,
      percentual: 75,
      eventos: [],
      metodologia: METODOLOGIA_PRESENCA_SENADO,
      ausencias: 1,
      ausenciasJustificadas: 0,
      sessoesComAfastamento: 0,
      sessoes: [],
    };
    const { clientes, senado } = clientesFalsos(
      {},
      {
        obterSenador: vi.fn(async () => parlamentar('senado', '6335', 'Damares')),
        obterPresenca: vi.fn(async () => pronto),
      },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({
      method: 'GET',
      url: '/api/parlamentares/senado/6335/presenca?inicio=2026-10-01',
    });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ casa: 'senado', percentual: 75, presencas: 3 });
    expect(senado.obterPresenca).toHaveBeenCalledWith('6335', '2026-10-01', '2026-10-29');
    await app.close();
  });
});

describe('GET /api/parlamentares/:casa/:id/votos', () => {
  it('Câmara: busca os votos de cada votação do Plenário e filtra o deputado', async () => {
    const vots = votacoesCamara();
    const votos = votosCamara();
    const alvo = votos[3]!.parlamentar.id; // votou "Não"
    const listarVotos = vi.fn(async (id: string) => (id === vots[0]!.id ? votos : []));
    const { clientes, camara } = clientesFalsos({
      obterDeputado: vi.fn(async () => parlamentar('camara', alvo, 'Fulano')),
      listarVotacoes: vi.fn(async () => vots),
      listarVotos,
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: `/api/parlamentares/camara/${alvo}/votos` });
    expect(r.statusCode).toBe(200);
    const c = r.json();
    expect(c.votacoesNoPeriodo).toBe(vots.length);
    expect(c.itens).toHaveLength(1);
    expect(c.itens[0].voto.voto).toBe('Não');
    expect(c.itens[0].votacao).toMatchObject({
      nominal: true,
      placar: { sim: 3, nao: 1, outros: 1 },
    });
    expect(camara.listarVotos).toHaveBeenCalledTimes(vots.length);
    expect(camara.listarVotacoes).toHaveBeenCalledWith({
      dataInicio: '2026-09-29',
      dataFim: '2026-10-29',
      idOrgao: 180,
    });
    await app.close();
  });

  it('Câmara: se os votos de uma votação falham, avisa que a lista pode estar incompleta', async () => {
    const vots = votacoesCamara();
    const { clientes } = clientesFalsos({
      obterDeputado: vi.fn(async () => parlamentar('camara', '1', 'Fulano')),
      listarVotacoes: vi.fn(async () => vots),
      listarVotos: vi.fn(async (id: string) =>
        id === vots[1]!.id ? Promise.reject(erroFonte('camara', 'FONTE_INDISPONIVEL')) : [],
      ),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares/camara/1/votos' });
    expect(r.statusCode).toBe(200);
    expect(r.json().avisos).toEqual([
      expect.objectContaining({ casa: 'camara', mensagem: expect.stringContaining('1 votação') }),
    ]);
    await app.close();
  });

  it('Senado: devolve os votos do senador', async () => {
    const votacao = votacoesSenado()[0]!;
    const voto = votosSenado(0)[0]!;
    const { clientes } = clientesFalsos(
      {},
      {
        obterSenador: vi.fn(async () => parlamentar('senado', '1', 'Fulano')),
        listarVotacoesDoSenador: vi.fn(async () => [{ votacao, voto }]),
      },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/parlamentares/senado/1/votos' });
    expect(r.statusCode).toBe(200);
    expect(r.json().itens).toEqual([JSON.parse(JSON.stringify({ votacao, voto }))]);
    await app.close();
  });
});
