import { describe, expect, it } from 'vitest';
import { ClienteCamara } from '../../src/clients/camara/index.js';
import { clienteComRotas, fixture, resposta } from './util.js';

describe('ClienteCamara', () => {
  it('segue rel=next até acabar e normaliza deputados', async () => {
    const pag1 = fixture<{ dados: unknown[]; links: unknown[] }>('deputados');
    const pag2 = {
      dados: [{ id: 1, nome: 'Fulano', siglaPartido: 'PT', siglaUf: 'SP' }],
      links: [{ rel: 'self', href: 'x' }],
    };
    const { cliente, chamadas } = clienteComRotas({
      '/deputados?itens=100&ordem=ASC&ordenarPor=nome': pag1,
      '/deputados?pagina=2&itens=2': pag2,
    });
    const lista = await cliente.listarDeputados();
    expect(lista.map((p) => p.nome)).toEqual(['Acácio Favacho', 'Adail Filho', 'Fulano']);
    expect(lista.every((p) => p.casa === 'camara')).toBe(true);
    expect(chamadas).toEqual([
      'https://dadosabertos.camara.leg.br/api/v2/deputados?itens=100&ordem=ASC&ordenarPor=nome',
      'https://dadosabertos.camara.leg.br/api/v2/deputados?pagina=2&itens=2',
    ]);
  });

  it('envia filtros e Accept JSON com User-Agent do projeto', async () => {
    const { cliente, fetchImpl } = clienteComRotas({ '/deputados': { dados: [], links: [] } });
    await cliente.listarDeputados({ nome: 'Nikolas', siglaUf: 'MG' });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(new URL(url).searchParams.get('nome')).toBe('Nikolas');
    expect(new URL(url).searchParams.get('siglaUf')).toBe('MG');
    const h = init.headers as Record<string, string>;
    expect(h.Accept).toBe('application/json');
    expect(h['User-Agent']).toMatch(/MonitorDoCongresso/);
  });

  it('obtém o detalhe do deputado', async () => {
    const { cliente } = clienteComRotas({ '/deputados/204379': fixture('deputado-detalhe') });
    const p = await cliente.obterDeputado(204379);
    expect(p.situacao).toBe('Exercício');
    expect(p.detalhes?.gabinete?.sala).toBe('414');
  });

  it('lista eventos do deputado e eventos da Casa', async () => {
    const { cliente } = clienteComRotas({
      '/deputados/204379/eventos': fixture('deputado-eventos'),
      '/eventos': fixture('eventos'),
    });
    const doDep = await cliente.listarEventosDoDeputado(204379, {
      dataInicio: '2025-09-09',
      dataFim: '2025-09-10',
    });
    expect(doDep.length).toBeGreaterThan(0);
    expect(doDep[0]?.casa).toBe('camara');
    const eventos = await cliente.listarEventos({ idOrgao: 180 });
    expect(eventos[0]?.id).toBe('77273');
  });

  it('obtém evento, pauta, presentes e votações do evento sem enviar "itens"', async () => {
    const { cliente, chamadas } = clienteComRotas({
      '/eventos/79107': fixture('evento-detalhe'),
      '/eventos/79107/pauta': fixture('evento-pauta'),
      '/eventos/79107/deputados': fixture('evento-deputados'),
      '/eventos/79107/votacoes': fixture('evento-votacoes'),
    });
    expect((await cliente.obterEvento(79107)).id).toBe('77273');
    expect(await cliente.obterPautaDoEvento(79107)).toHaveLength(2);
    expect(await cliente.listarPresentesDoEvento(79107)).toHaveLength(3);
    const vots = await cliente.listarVotacoesDoEvento(79107);
    expect(vots[0]?.resultado).toBe('aprovada');
    expect(chamadas.some((c) => c.includes('itens='))).toBe(false);
  });

  it('lista votações recentes', async () => {
    const { cliente } = clienteComRotas({ '/votacoes': fixture('votacoes') });
    const v = await cliente.listarVotacoes({ dataInicio: '2025-09-09', dataFim: '2025-09-10' });
    expect(v.length).toBeGreaterThan(0);
    expect(v.every((x) => x.casa === 'camara')).toBe(true);
  });

  it('pede um dia a mais em votações, porque a Câmara exclui a data final', async () => {
    const { cliente, chamadas } = clienteComRotas({ '/votacoes': { dados: [], links: [] } });
    await cliente.listarVotacoes({ dataInicio: '2026-12-31', dataFim: '2026-12-31' });
    const busca = new URL(chamadas[0]!).searchParams;
    expect(busca.get('dataInicio')).toBe('2026-12-31');
    expect(busca.get('dataFim')).toBe('2027-01-01');
  });

  it('divide votações de mais de 90 dias em janelas sem sobreposição, da mais recente à mais antiga', async () => {
    const votacao = (id: string) => ({ dados: [{ id }], links: [] });
    const fim = '&idOrgao=180&ordem=DESC&ordenarPor=dataHoraRegistro';
    const { cliente, chamadas } = clienteComRotas({
      [`/votacoes?itens=100&dataInicio=2026-04-04&dataFim=2026-07-04${fim}`]: votacao('3-1'),
      [`/votacoes?itens=100&dataInicio=2026-01-03&dataFim=2026-04-04${fim}`]: votacao('2-1'),
      [`/votacoes?itens=100&dataInicio=2026-01-01&dataFim=2026-01-03${fim}`]: votacao('1-1'),
    });
    const v = await cliente.listarVotacoes({
      dataInicio: '2026-01-01',
      dataFim: '2026-07-03',
      idOrgao: 180,
    });
    expect(v.map((x) => x.id)).toEqual(['3-1', '2-1', '1-1']);
    expect(chamadas).toHaveLength(3);
  });

  it('período de 90 dias, o limite, cabe em uma consulta só', async () => {
    const { cliente, chamadas } = clienteComRotas({ '/votacoes': { dados: [], links: [] } });
    await cliente.listarVotacoes({ dataInicio: '2026-01-01', dataFim: '2026-04-01' });
    expect(chamadas).toHaveLength(1);
  });

  it('divide proposições de mais de 90 dias e mantém a ordem por id', async () => {
    const pagina = (...ids: number[]) => ({
      dados: ids.map((id) => ({ id, siglaTipo: 'PL', numero: id, ano: 2026, ementa: 'x' })),
      links: [],
    });
    const fim = '&siglaTipo=PL&ordem=DESC&ordenarPor=id';
    const { cliente, chamadas } = clienteComRotas({
      [`/proposicoes?itens=100&dataApresentacaoInicio=2026-01-02&dataApresentacaoFim=2026-04-02${fim}`]:
        pagina(30, 10),
      [`/proposicoes?itens=100&dataApresentacaoInicio=2026-01-01&dataApresentacaoFim=2026-01-01${fim}`]:
        pagina(20),
    });
    const lista = await cliente.listarProposicoes({
      dataApresentacaoInicio: '2026-01-01',
      dataApresentacaoFim: '2026-04-02',
      siglaTipo: 'PL',
    });
    expect(lista.map((p) => p.id)).toEqual(['30', '20', '10']);
    expect(chamadas).toHaveLength(2);
  });

  it('obtém votação nominal com placar a partir dos votos', async () => {
    const { cliente } = clienteComRotas({
      '/votacoes/2481721-32': fixture('votacao-detalhe'),
      '/votacoes/2481721-32/votos': fixture('votacao-votos'),
      '/votacoes/2481721-32/orientacoes': fixture('votacao-orientacoes'),
    });
    const v = await cliente.obterVotacao('2481721-32');
    expect(v.nominal).toBe(true);
    expect(v.placar.sim).toBe(3);
    const o = await cliente.listarOrientacoes('2481721-32');
    expect(o).toContainEqual({ partidoOuBloco: 'PDT', orientacao: 'Sim' });
    expect((await cliente.listarVotos('2481721-32'))[0]?.parlamentar.nome).toBe('Samuel Viana');
  });

  it('votação sem votos registrados é simbólica', async () => {
    const detalhe = fixture<{ dados: Record<string, unknown> }>('votacao-detalhe');
    const { cliente } = clienteComRotas({
      '/votacoes/2554698-23': detalhe,
      '/votacoes/2554698-23/votos': fixture('votacao-votos-vazia'),
    });
    const v = await cliente.obterVotacao('2554698-23');
    expect(v.nominal).toBe(false);
    expect(v.placar).toEqual({ sim: 0, nao: 0, abstencao: 0, outros: 0 });
  });

  it('lista proposições e obtém o detalhe completo', async () => {
    const { cliente } = clienteComRotas({
      '/proposicoes': fixture('proposicoes'),
      '/proposicoes/2456284': fixture('proposicao-detalhe'),
      '/proposicoes/2456284/autores': fixture('proposicao-autores'),
      '/proposicoes/2456284/tramitacoes': fixture('proposicao-tramitacoes'),
      '/proposicoes/2456284/temas': fixture('proposicao-temas'),
      '/proposicoes/2456284/votacoes': fixture('proposicao-votacoes'),
    });
    const lista = await cliente.listarProposicoes({ siglaTipo: 'PL,PEC' });
    expect(lista[0]?.identificacao).toBe('PL 4534/2025');
    const p = await cliente.obterProposicao(2456284);
    expect(p.autores).toHaveLength(1);
    expect(p.tramitacao).toHaveLength(3);
    expect(p.temas).toHaveLength(2);
    expect(await cliente.listarAutores(2456284)).toHaveLength(1);
    expect(await cliente.listarTramitacoes(2456284)).toHaveLength(3);
    expect(await cliente.listarTemas(2456284)).toEqual([
      'Defesa e Segurança',
      'Direito Penal e Processual Penal',
    ]);
    expect(await cliente.listarVotacoesDaProposicao(2456284)).toHaveLength(2);
  });

  it('lista órgãos', async () => {
    const { cliente } = clienteComRotas({ '/orgaos': fixture('orgaos') });
    const o = await cliente.listarOrgaos({ sigla: 'PLEN' });
    expect(o[0]).toMatchObject({ id: 180, sigla: 'PLEN' });
  });

  it('usa o cache: segunda chamada igual não vai à rede', async () => {
    const { cliente, fetchImpl } = clienteComRotas({
      '/deputados/204379': fixture('deputado-detalhe'),
    });
    await cliente.obterDeputado(204379);
    await cliente.obterDeputado(204379);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('propaga ErroFonte em 404 sem repetir', async () => {
    const { cliente, fetchImpl } = clienteComRotas({});
    await expect(cliente.obterDeputado(1)).rejects.toMatchObject({
      codigo: 'FONTE_NAO_ENCONTRADO',
      fonte: 'Câmara dos Deputados',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('respeita o limite de páginas', async () => {
    const loop = {
      dados: [{ id: 1, nome: 'A' }],
      links: [
        { rel: 'next', href: 'https://dadosabertos.camara.leg.br/api/v2/deputados?pagina=2' },
      ],
    };
    const fetchImpl = async () => resposta(loop);
    const cliente = new ClienteCamara({
      maxPaginas: 3,
      httpOpcoes: { fetchImpl: fetchImpl as unknown as typeof fetch },
    });
    expect(await cliente.listarDeputados()).toHaveLength(3);
  });
});
