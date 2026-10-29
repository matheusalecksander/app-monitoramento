import { describe, expect, it, vi } from 'vitest';
import type { Evento, ProposicaoResumo } from '../../src/dominio/tipos.js';
import {
  appDeTeste,
  clientesFalsos,
  erroFonte,
  eventosCamara,
  pautaCamara,
  proposicaoCamara,
} from './util.js';

const sessaoSenado = (id: string, inicio: string): Evento => ({
  ...eventosCamara()[0]!,
  id,
  casa: 'senado',
  inicio,
  pauta: [],
});

describe('GET /api/agenda', () => {
  it('Câmara: eventos do Plenário com a pauta de cada um; junta com o Senado por data', async () => {
    const eventos = eventosCamara().map((e, i) => ({ ...e, inicio: `2026-11-0${3 + i}T10:00` }));
    const { clientes, camara, senado } = clientesFalsos(
      {
        listarEventos: vi.fn(async () => eventos),
        obterPautaDoEvento: vi.fn(async () => pautaCamara()),
      },
      { listarAgenda: vi.fn(async () => [sessaoSenado('s1', '2026-11-04T09:00')]) },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/agenda' });
    expect(r.statusCode).toBe(200);
    const { itens, avisos } = r.json() as { itens: Evento[]; avisos: unknown[] };
    expect(avisos).toEqual([]);
    expect(itens.map((e) => e.id)).toEqual([eventos[0]!.id, 's1', eventos[1]!.id]);
    expect(itens[0]!.pauta).toHaveLength(2);
    expect(camara.obterPautaDoEvento).toHaveBeenCalledTimes(eventos.length);
    // período padrão: de hoje até +7 dias
    expect(camara.listarEventos).toHaveBeenCalledWith({
      dataInicio: '2026-10-29',
      dataFim: '2026-11-05',
      idOrgao: 180,
    });
    expect(senado.listarAgenda).toHaveBeenCalledWith('2026-10-29', '2026-11-05');
    await app.close();
  });

  it('falha de uma Casa vira aviso', async () => {
    const { clientes } = clientesFalsos(
      { listarEventos: vi.fn(async () => Promise.reject(erroFonte('camara', 'FONTE_TIMEOUT'))) },
      { listarAgenda: vi.fn(async () => [sessaoSenado('s1', '2026-11-04T09:00')]) },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/agenda' });
    expect(r.statusCode).toBe(200);
    expect(r.json().itens).toHaveLength(1);
    expect(r.json().avisos[0]).toMatchObject({ casa: 'camara', fonte: 'Câmara dos Deputados' });
    await app.close();
  });

  it('pauta que falha mantém o evento sem pauta e avisa', async () => {
    const { clientes } = clientesFalsos({
      listarEventos: vi.fn(async () => eventosCamara()),
      obterPautaDoEvento: vi.fn(async () => Promise.reject(erroFonte('camara', 'FONTE_TIMEOUT'))),
    });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/agenda?casa=camara' });
    expect(r.statusCode).toBe(200);
    expect(r.json().itens[0].pauta).toEqual([]);
    expect(r.json().avisos).toHaveLength(2);
    await app.close();
  });
});

const resumo = (casa: 'camara' | 'senado', id: string): ProposicaoResumo => ({
  id,
  casa,
  tipo: 'PL',
  numero: Number(id),
  ano: 2026,
  identificacao: `PL ${id}/2026`,
  ementa: null,
});

describe('GET /api/proposicoes', () => {
  it('usa PL, PEC, PLP e MPV e 30 dias por padrão e intercala as Casas', async () => {
    const { clientes, camara, senado } = clientesFalsos(
      { listarProposicoes: vi.fn(async () => [resumo('camara', '1'), resumo('camara', '2')]) },
      { buscarProposicoes: vi.fn(async () => [resumo('senado', '10')]) },
    );
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/proposicoes' });
    expect(r.statusCode).toBe(200);
    expect(r.json().itens.map((p: ProposicaoResumo) => p.id)).toEqual(['1', '10', '2']);
    expect(camara.listarProposicoes).toHaveBeenCalledWith({
      dataApresentacaoInicio: '2026-09-29',
      dataApresentacaoFim: '2026-10-29',
      siglaTipo: 'PL,PEC,PLP,MPV',
      keywords: undefined,
    });
    expect(senado.buscarProposicoes).toHaveBeenCalledWith({
      inicio: '2026-09-29',
      fim: '2026-10-29',
      tipo: ['PL', 'PEC', 'PLP', 'MPV'],
      termo: undefined,
    });
    await app.close();
  });

  it('repassa tipo e termo de busca', async () => {
    const { clientes, camara } = clientesFalsos({ listarProposicoes: vi.fn(async () => []) });
    const app = await appDeTeste(clientes);
    await app.inject({ method: 'GET', url: '/api/proposicoes?casa=camara&tipo=pl,req&q=saude' });
    expect(camara.listarProposicoes).toHaveBeenCalledWith(
      expect.objectContaining({ siglaTipo: 'PL,REQ', keywords: 'saude' }),
    );
    await app.close();
  });

  it('limite corta depois de intercalar; padrão 50, máximo 200', async () => {
    const muitas = Array.from({ length: 80 }, (_, i) => resumo('camara', String(i + 1)));
    const { clientes } = clientesFalsos(
      { listarProposicoes: vi.fn(async () => muitas) },
      { buscarProposicoes: vi.fn(async () => [resumo('senado', '900')]) },
    );
    const app = await appDeTeste(clientes);
    const ids = async (url: string) =>
      ((await app.inject({ method: 'GET', url })).json().itens as ProposicaoResumo[]).map(
        (p) => p.id,
      );
    expect(await ids('/api/proposicoes?limite=3')).toEqual(['1', '900', '2']);
    expect(await ids('/api/proposicoes')).toHaveLength(50);
    expect(await ids('/api/proposicoes?limite=200')).toHaveLength(81);
    for (const ruim of ['0', '201', 'abc', '1.5']) {
      const r = await app.inject({ method: 'GET', url: `/api/proposicoes?limite=${ruim}` });
      expect(r.statusCode).toBe(400);
      expect(r.json().erro.codigo).toBe('parametro_invalido');
    }
    await app.close();
  });

  it('falha parcial vira aviso e falha total vira 502', async () => {
    const cai = (casa: 'camara' | 'senado') =>
      vi.fn(async () => Promise.reject(erroFonte(casa, 'FONTE_INDISPONIVEL')));
    const a = clientesFalsos(
      { listarProposicoes: vi.fn(async () => [resumo('camara', '1')]) },
      { buscarProposicoes: cai('senado') },
    );
    const app = await appDeTeste(a.clientes);
    const r = await app.inject({ method: 'GET', url: '/api/proposicoes' });
    expect(r.statusCode).toBe(200);
    expect(r.json().avisos).toEqual([expect.objectContaining({ casa: 'senado' })]);
    await app.close();

    const b = clientesFalsos(
      { listarProposicoes: cai('camara') },
      { buscarProposicoes: cai('senado') },
    );
    const app2 = await appDeTeste(b.clientes);
    expect((await app2.inject({ method: 'GET', url: '/api/proposicoes' })).statusCode).toBe(502);
    await app2.close();
  });
});

describe('GET /api/proposicoes/:casa/:id', () => {
  it('devolve o detalhe com autores, tramitação, link e resumo oficial', async () => {
    const { clientes } = clientesFalsos({ obterProposicao: vi.fn(async () => proposicaoCamara()) });
    const app = await appDeTeste(clientes);
    const r = await app.inject({ method: 'GET', url: '/api/proposicoes/camara/2456284' });
    expect(r.statusCode).toBe(200);
    const p = r.json();
    expect(p.autores.length).toBeGreaterThan(0);
    expect(p.tramitacao).toHaveLength(3);
    expect(p.urlTextoIntegral).toMatch(/^https?:\/\//);
    expect(p.resumo).toMatch(/Situação atual/);
    await app.close();
  });

  it('id inexistente devolve 404 (Senado nulo e Câmara por erro da fonte)', async () => {
    const { clientes } = clientesFalsos(
      {
        obterProposicao: vi.fn(async () =>
          Promise.reject(erroFonte('camara', 'FONTE_NAO_ENCONTRADO')),
        ),
      },
      { obterProposicao: vi.fn(async () => null) },
    );
    const app = await appDeTeste(clientes);
    for (const casa of ['camara', 'senado']) {
      const r = await app.inject({ method: 'GET', url: `/api/proposicoes/${casa}/1` });
      expect(r.statusCode).toBe(404);
      expect(r.json().erro.fonte).toBe('api');
    }
    await app.close();
  });
});
