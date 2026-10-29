import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Evento, ProposicaoResumo } from '@/api';
import { PaginaAgenda } from '@/paginas/PaginaAgenda';
import { mockarApi, renderizar, status } from '../../util';

const proposicao: ProposicaoResumo = {
  id: '10',
  casa: 'camara',
  tipo: 'PL',
  numero: 1234,
  ano: 2026,
  identificacao: 'PL 1234/2026',
  ementa: 'Dispõe sobre a merenda escolar.',
};

const camara: Evento = {
  id: 'e1',
  casa: 'camara',
  inicio: '2026-11-03T14:30',
  fim: null,
  tipo: 'Sessão Deliberativa Extraordinária',
  descricao: 'Sessão Deliberativa Extraordinária do Plenário',
  local: 'Plenário Ulysses Guimarães',
  situacao: 'Convocada',
  pauta: [
    {
      ordem: 1,
      topico: null,
      proposicao,
      // a Câmara devolve o relator como objeto de deputado
      relator: { id: 209787, nome: 'Nikolas Ferreira' } as unknown as string,
      regime: 'Urgência (Art. 155)',
      situacao: 'Pronta para Pauta',
    },
    {
      ordem: 2,
      topico: 'Requerimento sem número',
      proposicao: null,
      relator: null,
      regime: 'Ordinário',
      situacao: null,
    },
  ],
};
const senadoSemPauta: Evento = {
  id: 's1',
  casa: 'senado',
  inicio: '2026-11-03T10:00',
  fim: null,
  tipo: 'Sessão do Congresso Nacional',
  descricao: null,
  local: 'Plenário do Senado',
  situacao: null,
  pauta: [],
};
const outroDia: Evento = { ...camara, id: 'e2', inicio: '2026-11-05T09:00', pauta: [] };

const rota = '/agenda?inicio=2026-11-02&fim=2026-11-08';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('PaginaAgenda', () => {
  it('agrupa por dia, com dia da semana e data', async () => {
    const { chamadas } = mockarApi({
      '/api/agenda': { itens: [outroDia, senadoSemPauta, camara], avisos: [] },
    });
    renderizar(<PaginaAgenda />, rota);
    const dia3 = await screen.findByRole('region', { name: 'terça-feira, 03/11/2026' });
    expect(within(dia3).getAllByRole('article')).toHaveLength(2);
    // ordenados por horário: Senado 10h antes da Câmara 14h30
    expect(within(dia3).getAllByRole('heading', { level: 3 })[0]).toHaveTextContent(
      'Sessão do Congresso Nacional',
    );
    expect(within(dia3).getByText('14h30')).toBeInTheDocument();
    const dia5 = screen.getByRole('region', { name: 'quinta-feira, 05/11/2026' });
    expect(within(dia5).getAllByRole('article')).toHaveLength(1);
    expect(chamadas[0]).toContain('inicio=2026-11-02');
    expect(chamadas[0]).toContain('fim=2026-11-08');
    expect(screen.getByText(/Fonte: Câmara dos Deputados.*Senado Federal/)).toBeInTheDocument();
  });

  it('usa hoje até +7 dias quando a URL não traz período', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 9, 29, 12) });
    const { chamadas } = mockarApi({ '/api/agenda': { itens: [], avisos: [] } });
    renderizar(<PaginaAgenda />, '/agenda');
    await screen.findByText('Nenhuma sessão marcada nesta semana');
    expect(chamadas[0]).toContain('inicio=2026-10-29');
    expect(chamadas[0]).toContain('fim=2026-11-05');
  });

  it('navega entre semanas pela URL e mantém a Casa', async () => {
    const { chamadas } = mockarApi({ '/api/agenda': { itens: [camara], avisos: [] } });
    const u = userEvent.setup();
    renderizar(<PaginaAgenda />, `${rota}&casa=camara`);
    await screen.findByText('PL 1234/2026');
    expect(screen.getByText('Período: 02/11/2026 a 08/11/2026')).toBeInTheDocument();

    await u.click(screen.getByRole('link', { name: 'Próxima semana' }));
    await screen.findByText('Período: 09/11/2026 a 15/11/2026');
    await waitFor(() => expect(chamadas.at(-1)).toContain('inicio=2026-11-09'));
    expect(chamadas.at(-1)).toContain('fim=2026-11-15');
    expect(chamadas.at(-1)).toContain('casa=camara');

    await u.click(screen.getByRole('link', { name: 'Semana anterior' }));
    await u.click(screen.getByRole('link', { name: 'Semana anterior' }));
    await screen.findByText('Período: 26/10/2026 a 01/11/2026');

    await u.click(screen.getByRole('link', { name: 'Esta semana' }));
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Esta semana' })).toHaveAttribute(
        'aria-current',
        'page',
      ),
    );
  });

  it('mostra o item de pauta com links, relator, regime e termo do glossário', async () => {
    mockarApi({ '/api/agenda': { itens: [camara], avisos: [] } });
    renderizar(<PaginaAgenda />, rota);
    const link = await screen.findByRole('link', { name: 'PL 1234/2026' });
    expect(link).toHaveAttribute('href', '/proposicoes/camara/10');
    expect(screen.getByText('Dispõe sobre a merenda escolar.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nikolas Ferreira' })).toHaveAttribute(
      'href',
      '/parlamentar/camara/209787',
    );
    expect(screen.getByRole('button', { name: /Urgência \(Art\. 155\)/ })).toBeInTheDocument();
    expect(screen.getByText(/Pronta para Pauta/)).toBeInTheDocument();
    expect(screen.getByText('Requerimento sem número')).toBeInTheDocument();
    expect(screen.getByText('Local: Plenário Ulysses Guimarães')).toBeInTheDocument();
    expect(screen.getByText('Sessão Deliberativa Extraordinária')).toBeInTheDocument();
  });

  it('aceita relator em texto, sem link', async () => {
    const ev = { ...camara, pauta: [{ ...camara.pauta[0]!, relator: 'Fulana de Tal' }] };
    mockarApi({ '/api/agenda': { itens: [ev], avisos: [] } });
    renderizar(<PaginaAgenda />, rota);
    expect(await screen.findByText(/Fulana de Tal/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Fulana de Tal' })).not.toBeInTheDocument();
  });

  it('explica o evento sem pauta em vez de lista vazia', async () => {
    mockarApi({ '/api/agenda': { itens: [senadoSemPauta], avisos: [] } });
    renderizar(<PaginaAgenda />, rota);
    expect(await screen.findByText(/não tem pauta.*Congresso Nacional/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Pauta' })).not.toBeInTheDocument();
  });

  it('mostra aviso parcial junto com os dados', async () => {
    mockarApi({
      '/api/agenda': {
        itens: [camara],
        avisos: [
          {
            casa: 'senado',
            fonte: 'Senado',
            mensagem: 'A agenda do Senado está indisponível agora.',
          },
        ],
      },
    });
    renderizar(<PaginaAgenda />, rota);
    expect(
      await screen.findByText('A agenda do Senado está indisponível agora.'),
    ).toBeInTheDocument();
    expect(screen.getByText('PL 1234/2026')).toBeInTheDocument();
    expect(screen.getByText(/Fonte: Câmara dos Deputados — Dados Abertos/)).toBeInTheDocument();
    expect(screen.queryByText(/Senado Federal — Dados Abertos/)).not.toBeInTheDocument();
  });

  it('mostra o estado vazio', async () => {
    mockarApi({ '/api/agenda': { itens: [], avisos: [] } });
    renderizar(<PaginaAgenda />, rota);
    expect(await screen.findByText('Nenhuma sessão marcada nesta semana')).toBeInTheDocument();
  });

  it('mostra erro com tentar de novo', async () => {
    mockarApi({
      '/api/agenda': status(502, {
        erro: { codigo: 'FONTE_CAMARA', mensagem: 'A Câmara não respondeu.', fonte: 'Câmara' },
      }),
    });
    renderizar(<PaginaAgenda />, rota);
    expect(await screen.findByRole('button', { name: /Tentar de novo/ })).toBeInTheDocument();
  });
});
