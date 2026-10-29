import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Votacao } from '@/api';
import { PaginaVotacoes } from '@/paginas/PaginaVotacoes';
import { mockarApi, renderizar, status } from '../../util';

const camara: Votacao = {
  id: '2236186-60',
  casa: 'camara',
  data: '2026-10-28T16:00',
  descricao: 'Aprovada a urgência para o PL 703/2022',
  resultado: 'aprovada',
  nominal: false,
  placar: { sim: 0, nao: 0, abstencao: 0, outros: 0 },
  proposicao: null,
};
const senadoNominal: Votacao = {
  ...camara,
  id: '591273-7108',
  casa: 'senado',
  descricao: 'Votação da PEC 12/2026',
  resultado: 'rejeitada',
  nominal: true,
};
const senadoSecreta: Votacao = {
  ...senadoNominal,
  id: '586477-7104',
  descricao: 'Escolha de autoridade',
  nominal: false,
};

afterEach(() => vi.unstubAllGlobals());

describe('PaginaVotacoes', () => {
  it('mostra a Câmara sem placar e com o aviso, e o Senado com etiqueta', async () => {
    mockarApi({
      '/api/votacoes': { itens: [camara, senadoNominal, senadoSecreta], avisos: [] },
    });
    renderizar(<PaginaVotacoes />, '/votacoes');
    expect(await screen.findByText('Aprovada a urgência para o PL 703/2022')).toBeInTheDocument();
    expect(screen.getByText(/não mostramos o placar/)).toBeInTheDocument();
    expect(screen.getAllByText('Votação nominal')).toHaveLength(1);
    expect(screen.getAllByText('Votação secreta')).toHaveLength(1);
    expect(screen.queryByText(/Sim \d/)).not.toBeInTheDocument();
    expect(screen.getByText(/Fonte:/)).toBeInTheDocument();
  });

  it('só Senado: sem aviso da Câmara', async () => {
    mockarApi({ '/api/votacoes': { itens: [senadoNominal], avisos: [] } });
    renderizar(<PaginaVotacoes />, '/votacoes?casa=senado');
    await screen.findByText('Votação da PEC 12/2026');
    expect(screen.queryByText(/não mostramos o placar/)).not.toBeInTheDocument();
  });

  it('envia casa, período e limite para a API', async () => {
    const { chamadas } = mockarApi({ '/api/votacoes': { itens: [camara], avisos: [] } });
    renderizar(
      <PaginaVotacoes />,
      '/votacoes?casa=camara&inicio=2026-09-01&fim=2026-09-30&limite=50',
    );
    await screen.findByText(camara.descricao!);
    expect(chamadas[0]).toContain('casa=camara');
    expect(chamadas[0]).toContain('inicio=2026-09-01');
    expect(chamadas[0]).toContain('fim=2026-09-30');
    expect(chamadas[0]).toContain('limite=50');
  });

  it('atalho de 30 dias refaz a consulta com período', async () => {
    const { chamadas } = mockarApi({ '/api/votacoes': { itens: [camara], avisos: [] } });
    renderizar(<PaginaVotacoes />, '/votacoes');
    await screen.findByText(camara.descricao!);
    expect(chamadas[0]).not.toContain('inicio=');
    expect(screen.getByRole('button', { name: 'Últimos 7 dias' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Últimos 30 dias' }));
    await waitFor(() => expect(chamadas.some((c) => c.includes('inicio='))).toBe(true));
  });

  it('valida período invertido', async () => {
    mockarApi({ '/api/votacoes': { itens: [camara], avisos: [] } });
    renderizar(<PaginaVotacoes />, '/votacoes');
    await screen.findByText(camara.descricao!);
    await userEvent.type(screen.getByLabelText('De'), '2026-10-10');
    await userEvent.type(screen.getByLabelText('Até'), '2026-10-01');
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar período' }));
    expect(screen.getByText(/anterior ou igual/)).toBeInTheDocument();
  });

  it('mostra aviso parcial', async () => {
    mockarApi({
      '/api/votacoes': {
        itens: [camara],
        avisos: [{ casa: 'senado', fonte: 'Senado', mensagem: 'O Senado não respondeu agora.' }],
      },
    });
    renderizar(<PaginaVotacoes />, '/votacoes');
    expect(await screen.findByText('O Senado não respondeu agora.')).toBeInTheDocument();
    expect(screen.getByText(/Fonte: Câmara dos Deputados/)).toBeInTheDocument();
    expect(screen.queryByText(/Senado Federal — Dados Abertos/)).not.toBeInTheDocument();
  });

  it('vazio sugere ampliar o período', async () => {
    const { chamadas } = mockarApi({ '/api/votacoes': { itens: [], avisos: [] } });
    renderizar(<PaginaVotacoes />, '/votacoes');
    expect(await screen.findByText('Nenhuma votação neste período')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver os últimos 30 dias' }));
    await waitFor(() => expect(chamadas.some((c) => c.includes('inicio='))).toBe(true));
  });

  it('erro mostra mensagem amigável e tenta de novo', async () => {
    let falhar = true;
    mockarApi({
      '/api/votacoes': () =>
        falhar
          ? status(502, {
              erro: {
                codigo: 'FONTE_INDISPONIVEL',
                mensagem: 'Fonte fora do ar.',
                fonte: 'camara',
              },
            })
          : { itens: [camara], avisos: [] },
    });
    renderizar(<PaginaVotacoes />, '/votacoes');
    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText('Fonte fora do ar.')).toBeInTheDocument();
    falhar = false;
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText(camara.descricao!)).toBeInTheDocument();
  });

  it('mostra carregamento', () => {
    mockarApi({ '/api/votacoes': () => new Promise(() => {}) as never });
    renderizar(<PaginaVotacoes />, '/votacoes');
    expect(screen.getByText('Carregando')).toBeInTheDocument();
  });
});
