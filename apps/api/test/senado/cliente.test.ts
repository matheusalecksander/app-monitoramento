import { describe, expect, it } from 'vitest';
import { criarClienteSenado } from '../../src/clients/senado/cliente-senado.js';
import type {
  RespostaListaSenadoresDto,
  VotacaoSenadoDto,
} from '../../src/clients/senado/tipos.js';
import { toArray } from '../../src/clients/senado/util.js';
import { fixture, transporteFalso } from './helpers.js';

describe('cliente do Senado (transporte mockado)', () => {
  it('listarSenadores: filtra nome (sem acento), UF e partido localmente', async () => {
    const t = transporteFalso({ '/senador/lista/atual': fixture('senadores-lista') });
    const c = criarClienteSenado(t.obterJson);
    const todos = await c.listarSenadores();
    expect(todos).toHaveLength(3);
    expect(t.chamadas).toEqual(['/senador/lista/atual']);
    const uf = todos[0]!.uf!;
    expect((await c.listarSenadores({ uf: uf.toLowerCase() })).every((p) => p.uf === uf)).toBe(
      true,
    );
    expect(await c.listarSenadores({ nome: 'ALAN rick' })).toHaveLength(1);
    expect(await c.listarSenadores({ partido: 'republicanos' })).toHaveLength(1);
    expect(await c.listarSenadores({ nome: 'zzzz' })).toEqual([]);
  });

  it('listarSenadores: lista com um senador como objeto e lista ausente', async () => {
    const um = fixture<RespostaListaSenadoresDto>('senadores-lista');
    const parlamentares = um.ListaParlamentarEmExercicio!.Parlamentares!;
    parlamentares.Parlamentar = toArray(parlamentares.Parlamentar)[0];
    expect(
      await criarClienteSenado(
        transporteFalso({ '/senador/lista/atual': um }).obterJson,
      ).listarSenadores(),
    ).toHaveLength(1);
    const vazio = { ListaParlamentarEmExercicio: { Parlamentares: null } };
    expect(
      await criarClienteSenado(
        transporteFalso({ '/senador/lista/atual': vazio }).obterJson,
      ).listarSenadores(),
    ).toEqual([]);
  });

  it('obterSenador e listarAfastamentos usam os caminhos reais (datas AAAAMMDD)', async () => {
    const t = transporteFalso({
      '/senador/5012': fixture('senador-detalhe'),
      '/senador/5012/licencas': fixture('senador-licencas'),
    });
    const c = criarClienteSenado(t.obterJson);
    expect((await c.obterSenador('5012')).detalhes?.nomeCivil).toMatch(/Randolph/);
    const af = await c.listarAfastamentos('5012', { inicio: '2025-01-01', fim: '2026-10-29' });
    expect(af).toHaveLength(3);
    expect(t.chamadas).toContain('/senador/5012/licencas?dataInicio=20250101&dataFim=20261029');
  });

  it('listarSenadoresAfastados', async () => {
    const c = criarClienteSenado(
      transporteFalso({ '/senador/afastados': fixture('senadores-afastados') }).obterJson,
    );
    const r = await c.listarSenadoresAfastados();
    expect(r).toHaveLength(2);
    expect(r[0]?.situacao).toBe('Fora de exercício');
  });

  it('listarVotacoes e obterVotacao usam /votacao (datas ISO)', async () => {
    const t = transporteFalso({
      '/votacao?dataInicio=2026-06-01&dataFim=2026-10-31': fixture('votacoes'),
      '/votacao?codigoSessao=591267': fixture<VotacaoSenadoDto[]>('votacoes').filter(
        (v) => v.codigoSessao === 591267,
      ),
    });
    const c = criarClienteSenado(t.obterJson);
    const lista = await c.listarVotacoes('2026-06-01', '2026-10-31');
    expect(lista.map((v) => v.id)).toEqual([
      '591273-7108',
      '591267-7107',
      '591267-7106',
      '564648-7093',
    ]);
    const d = await c.obterVotacao('591267-7107');
    expect(d?.votacao.id).toBe('591267-7107');
    expect(d?.votos).toHaveLength(7);
    expect(await c.obterVotacao('591267-0000')).toBeNull();
    expect(await c.obterVotacao('invalido')).toBeNull();
  });

  it('períodos de mais de 1 ano são divididos em janelas', async () => {
    const t = transporteFalso({ '/votacao?': [] });
    await criarClienteSenado(t.obterJson).listarVotacoes('2024-01-01', '2026-01-01');
    expect(t.chamadas.length).toBe(3);
    expect(t.chamadas[0]).toBe('/votacao?dataInicio=2024-01-01&dataFim=2024-12-26');
    expect(t.chamadas[1]).toMatch(/dataInicio=2024-12-27/);
  });

  it('listarVotacoesDoSenador filtra por codigoParlamentar e devolve voto com explicação', async () => {
    const t = transporteFalso({
      '/votacao?dataInicio=2026-09-01&dataFim=2026-10-28&codigoParlamentar=5012':
        fixture('votacao-senador'),
    });
    const r = await criarClienteSenado(t.obterJson).listarVotacoesDoSenador(
      '5012',
      '2026-09-01',
      '2026-10-28',
    );
    expect(r).toHaveLength(5);
    expect(r[0]!.votacao.data! >= r[4]!.votacao.data!).toBe(true);
    expect(r.every((x) => x.voto.parlamentar.id === '5012')).toBe(true);
    expect(r.find((x) => x.voto.voto === 'Votou')?.votacao.nominal).toBe(false);
    expect(r.find((x) => x.voto.voto === 'Sim')?.voto.votoExplicado).toBe('Votou a favor.');
  });

  it('obterPresenca junta votações do senador e licenças', async () => {
    const t = transporteFalso({
      '/votacao?dataInicio=2026-06-01&dataFim=2026-10-31&codigoParlamentar=4694':
        fixture('votacoes'),
      '/senador/4694/licencas': fixture('senador-licencas'),
    });
    const r = await criarClienteSenado(t.obterJson).obterPresenca(
      '4694',
      '2026-06-01',
      '2026-10-31',
    );
    expect(r.sessoesNoPeriodo).toBe(2);
    expect(r.metodologia).toMatch(/indicador/);
  });

  it('listarAgenda: um dia usa /dia; período usa /mes com AAAAMMDD, filtra e remove duplicadas', async () => {
    const mes = fixture('agenda-mes');
    const t = transporteFalso({
      '/plenario/agenda/dia/20261028': fixture('agenda-dia'),
      '/plenario/agenda/mes/20261006': mes,
      '/plenario/agenda/mes/20261101': { AgendaPlenario: { Sessoes: null } },
    });
    const c = criarClienteSenado(t.obterJson);
    const dia = await c.listarAgenda('2026-10-28', '2026-10-28');
    expect(dia).toHaveLength(1);
    expect(dia[0]?.pauta.length).toBeGreaterThan(0);
    const periodo = await c.listarAgenda('2026-10-06', '2026-11-05');
    expect(t.chamadas.filter((x) => x.includes('/mes/'))).toEqual([
      '/plenario/agenda/mes/20261006',
      '/plenario/agenda/mes/20261101',
    ]);
    expect(periodo.every((e) => e.inicio! >= '2026-10-06')).toBe(true);
  });

  it('buscarProposicoes: uma consulta por sigla, sem repetidos, com fallback no /materia', async () => {
    const t = transporteFalso({ '/processo?': fixture('processos') });
    const c = criarClienteSenado(t.obterJson);
    const r = await c.buscarProposicoes({
      inicio: '2026-10-01',
      fim: '2026-10-28',
      tipo: 'PL,PEC',
      termo: 'saúde',
    });
    expect(t.chamadas).toHaveLength(2);
    expect(t.chamadas[0]).toBe(
      '/processo?dataInicioApresentacao=2026-10-01&dataFimApresentacao=2026-10-28&sigla=PL&termo=sa%C3%BAde',
    );
    expect(r).toHaveLength(3); // mesmas 3 proposições nas duas consultas, sem duplicar

    const f = transporteFalso({
      '/processo?': new Error('fora do ar'),
      '/materia/pesquisa/lista': fixture('materia-pesquisa'),
    });
    const legado = await criarClienteSenado(f.obterJson).buscarProposicoes({
      inicio: '2026-10-01',
      fim: '2026-10-28',
      tipo: 'PL',
    });
    expect(legado[0]?.identificacao).toBe('PL 5503/2026');
    expect(f.chamadas[1]).toMatch(
      /dataInicioApresentacao=20261001&dataFimApresentacao=20261028&sigla=PL/,
    );
  });

  it('buscarProposicoes: lista de 1 item e lista vazia', async () => {
    const um = await criarClienteSenado(
      transporteFalso({ '/processo?': fixture('processos-um-item') }).obterJson,
    ).buscarProposicoes({ inicio: '2026-10-01', fim: '2026-10-28' });
    expect(um).toHaveLength(1);
    const vazio = await criarClienteSenado(
      transporteFalso({ '/processo?': [] }).obterJson,
    ).buscarProposicoes({ inicio: '2026-10-01', fim: '2026-10-28' });
    expect(vazio).toEqual([]);
  });

  it('obterProposicao: resolve codigoMateria em /processo e lê /processo/{id}', async () => {
    const t = transporteFalso({
      '/processo?codigoMateria=175895': fixture('processos-um-item'),
      '/processo/9111471': fixture('processo-detalhe'),
    });
    const p = await criarClienteSenado(t.obterJson).obterProposicao('175895');
    expect(p?.identificacao).toBe('PL 5503/2026');
    expect(p?.autores).toHaveLength(1);
    expect(p?.resumo).toMatch(/Situação atual/);
    expect(t.chamadas).toEqual(['/processo?codigoMateria=175895', '/processo/9111471']);
  });

  it('obterProposicao: cai para /materia quando /processo falha', async () => {
    const t = transporteFalso({
      '/processo': new Error('indisponível'),
      '/materia/175895': {
        DetalheMateria: {
          Materia: {
            IdentificacaoMateria: {
              CodigoMateria: '175895',
              SiglaSubtipoMateria: 'PL',
              NumeroMateria: '05503',
              AnoMateria: '2026',
              DescricaoIdentificacaoMateria: 'PL 5503/2026',
            },
            DadosBasicosMateria: { EmentaMateria: 'Ementa' },
          },
        },
      },
      '/materia/movimentacoes/175895': { MovimentacaoMateria: { Materia: {} } },
      '/materia/textos/175895': {
        TextoMateria: {
          Materia: { Textos: { Texto: { DescricaoTipoTexto: 'Projeto', UrlTexto: 'http://x/y' } } },
        },
      },
    });
    const p = await criarClienteSenado(t.obterJson).obterProposicao('175895');
    expect(p).toMatchObject({ id: '175895', ementa: 'Ementa', urlTextoIntegral: 'https://x/y' });
  });

  it('obterProposicao: propaga o erro original se /processo e /materia falharem', async () => {
    const t = transporteFalso({
      '/processo': new Error('erro processo'),
      '/materia': new Error('erro materia'),
    });
    await expect(criarClienteSenado(t.obterJson).obterProposicao('1')).rejects.toThrow(
      'erro processo',
    );
  });
});
