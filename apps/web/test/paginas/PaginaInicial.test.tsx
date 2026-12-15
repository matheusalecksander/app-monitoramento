import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Evento, Parlamentar, ProposicaoResumo, Votacao } from '@/api';
import { PaginaInicial } from '@/paginas/PaginaInicial';
import { mockarApi, renderizar, status } from '../util';

const proposicao: ProposicaoResumo = {
  id: '10',
  casa: 'camara',
  tipo: 'PL',
  numero: 1234,
  ano: 2026,
  identificacao: 'PL 1234/2026',
  ementa: 'Dispõe sobre a merenda escolar.',
};

const evento: Evento = {
  id: 'e1',
  casa: 'camara',
  inicio: '2026-11-03T14:30',
  fim: null,
  tipo: 'Sessão Deliberativa Extraordinária',
  descricao: 'Sessão Deliberativa Extraordinária do Plenário',
  local: 'Plenário Ulysses Guimarães',
  situacao: 'Convocada',
  pauta: [{ ordem: 1, topico: null, proposicao, relator: null, regime: null, situacao: null }],
};

const votacaoCamara: Votacao = {
  id: '2236186-60',
  casa: 'camara',
  data: '2026-10-28T16:00',
  descricao: 'Aprovada a urgência para o PL 703/2022',
  resultado: 'aprovada',
  nominal: false,
  placar: { sim: 0, nao: 0, abstencao: 0, outros: 0 },
  proposicao: null,
};
const votacaoSenado: Votacao = {
  ...votacaoCamara,
  id: '591273-7108',
  casa: 'senado',
  descricao: 'Votação da PEC 12/2026',
  resultado: 'indefinido',
  nominal: true,
};

const parlamentar: Parlamentar = {
  id: '209787',
  casa: 'camara',
  nome: 'Nikolas Ferreira',
  partido: 'ALFA',
  uf: 'MG',
  fotoUrl: null,
  email: null,
  situacao: 'Exercício',
  urlOficial: null,
};

const ok = (itens: unknown[], avisos: unknown[] = []) => ({ itens, avisos });

afterEach(() => vi.unstubAllGlobals());

describe('Início', () => {
  it('mostra "Carregando" enquanto as consultas estão pendentes', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );
    renderizar(<PaginaInicial />);
    expect(screen.getAllByText('Carregando')).toHaveLength(3);
    expect(screen.getAllByText('Carregando')[0]!.closest('[aria-busy]')).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('renderiza os três blocos com dados, o aviso da Câmara e a fonte', async () => {
    mockarApi({
      '/api/agenda': ok([evento]),
      '/api/votacoes': ok([votacaoCamara, votacaoSenado]),
      '/api/proposicoes': ok([proposicao]),
    });
    renderizar(<PaginaInicial />);

    const pauta = await screen.findByRole('region', { name: 'O que está na pauta esta semana' });
    expect(await within(pauta).findByText('Plenário Ulysses Guimarães')).toBeInTheDocument();
    expect(within(pauta).getByRole('link', { name: 'PL 1234/2026' })).toHaveAttribute(
      'href',
      '/proposicoes/camara/10',
    );
    expect(within(pauta).getByText('14h30')).toBeInTheDocument();
    expect(within(pauta).getByText('03/11/2026')).toBeInTheDocument();

    const votos = await screen.findByRole('region', { name: 'Últimas votações' });
    expect(await within(votos).findByText('Aprovada')).toBeInTheDocument();
    expect(within(votos).getByText('Resultado no detalhe')).toBeInTheDocument();
    expect(within(votos).getAllByText('Ver placar e votos')).toHaveLength(2);
    expect(within(votos).getByText(/não mostramos o placar/i)).toBeInTheDocument();
    expect(within(votos).getByText('Votação nominal')).toBeInTheDocument(); // só no Senado

    const projetos = await screen.findByRole('region', {
      name: 'Projetos apresentados recentemente',
    });
    expect(await within(projetos).findByText('PL 1234/2026')).toBeInTheDocument();
    expect(within(projetos).getByText('Projeto de Lei')).toBeInTheDocument();
    expect(
      within(projetos).getByText(/Fonte: Câmara dos Deputados — Dados Abertos e Senado/),
    ).toBeInTheDocument();
  });

  it('mostra o aviso parcial e refaz a consulta em "Tentar de novo"', async () => {
    let chamadas = 0;
    mockarApi({
      '/api/agenda': () => {
        chamadas++;
        return ok(
          [evento],
          [
            {
              casa: 'senado',
              fonte: 'Senado Federal',
              mensagem: 'Não foi possível consultar Senado Federal agora.',
            },
          ],
        );
      },
      '/api/votacoes': ok([]),
      '/api/proposicoes': ok([]),
    });
    renderizar(<PaginaInicial />);
    const aviso = await screen.findByText('Não foi possível consultar Senado Federal agora.');
    expect(aviso).toBeInTheDocument();
    // a Casa que falhou não é citada como fonte
    const pauta = screen.getByRole('region', { name: 'O que está na pauta esta semana' });
    expect(
      within(pauta).getByText(/^Fonte: Câmara dos Deputados — Dados Abertos/),
    ).toBeInTheDocument();
    expect(within(pauta).queryByText(/Senado Federal — Dados Abertos/)).toBeNull();

    await userEvent.click(within(pauta).getByRole('button', { name: 'Tentar de novo' }));
    await waitFor(() => expect(chamadas).toBe(2));
  });

  it('mostra estados vazios com explicação', async () => {
    mockarApi({ '/api/agenda': ok([]), '/api/votacoes': ok([]), '/api/proposicoes': ok([]) });
    renderizar(<PaginaInicial />);
    expect(await screen.findByText('Nenhuma sessão na pauta desta semana')).toBeInTheDocument();
    expect(screen.getByText('Nenhuma votação nos últimos dias')).toBeInTheDocument();
    expect(screen.getByText('Nenhum projeto apresentado no período')).toBeInTheDocument();
  });

  it('erro de um bloco mostra a mensagem amigável da API sem derrubar os outros', async () => {
    let falhar = true;
    mockarApi({
      '/api/agenda': ok([evento]),
      '/api/votacoes': () =>
        falhar
          ? status(502, {
              erro: {
                codigo: 'FONTE_INDISPONIVEL',
                mensagem: 'A Câmara dos Deputados está fora do ar agora.',
                fonte: 'Câmara dos Deputados',
              },
            })
          : ok([votacaoCamara]),
      '/api/proposicoes': ok([proposicao]),
    });
    renderizar(<PaginaInicial />);
    expect(
      await screen.findByText('A Câmara dos Deputados está fora do ar agora.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('Plenário Ulysses Guimarães')).toBeInTheDocument();

    falhar = false;
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Aprovada')).toBeInTheDocument();
  });

  it('erro de rede mostra mensagem em português', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    renderizar(<PaginaInicial />);
    await waitFor(() =>
      expect(screen.getAllByText(/Não conseguimos falar com o servidor/)).toHaveLength(3),
    );
  });

  it('o filtro ?casa= vai para a API e limites são enviados', async () => {
    const { chamadas } = mockarApi({
      '/api/agenda': ok([]),
      '/api/votacoes': ok([]),
      '/api/proposicoes': ok([]),
    });
    renderizar(<PaginaInicial />, '/?casa=senado');
    await screen.findByText('Nenhuma sessão na pauta desta semana');
    expect(chamadas).toContain('/api/agenda?casa=senado');
    expect(chamadas).toContain('/api/votacoes?casa=senado&limite=5');
    expect(chamadas).toContain('/api/proposicoes?casa=senado&limite=5');
    expect(screen.getByRole('button', { name: 'Senado' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('/?busca= mostra os resultados na própria Início', async () => {
    const { chamadas } = mockarApi({ '/api/parlamentares': ok([parlamentar]) });
    renderizar(<PaginaInicial />, '/?busca=Nikolas');
    expect(await screen.findByRole('link', { name: /Nikolas Ferreira/ })).toHaveAttribute(
      'href',
      '/parlamentar/camara/209787',
    );
    expect(chamadas).toEqual(['/api/parlamentares?nome=Nikolas']);
    expect(screen.queryByText('Últimas votações')).toBeNull();
  });
});
