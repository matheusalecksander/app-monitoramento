import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Proposicao, ProposicaoResumo, Tramitacao } from '@/api';
import { PaginaDetalheProposicao } from '@/paginas/PaginaDetalheProposicao';
import { PaginaProposicoes } from '@/paginas/PaginaProposicoes';
import { mockarApi, renderizar, status } from '../../util';

const resumo = (n: number, casa: 'camara' | 'senado' = 'camara'): ProposicaoResumo => ({
  id: String(n),
  casa,
  tipo: 'PL',
  numero: n,
  ano: 2026,
  identificacao: `PL ${n}/2026`,
  ementa: `Ementa do projeto ${n}.`,
});
const lote = (qtd: number) => Array.from({ length: qtd }, (_, i) => resumo(i + 1));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 9, 29, 12) });
  window.localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('PaginaProposicoes', () => {
  const abrir = (rota = '/proposicoes') => renderizar(<PaginaProposicoes />, rota);

  it('usa 30 dias e limite 30 por padrão e mostra os cartões', async () => {
    const { chamadas } = mockarApi({ '/api/proposicoes': { itens: [resumo(1)], avisos: [] } });
    abrir();
    expect(await screen.findByText('PL 1/2026')).toBeInTheDocument();
    expect(chamadas[0]).toContain('inicio=2026-09-29');
    expect(chamadas[0]).toContain('fim=2026-10-29');
    expect(chamadas[0]).toContain('limite=30');
    expect(screen.getByText(/Fonte: Câmara/)).toBeInTheDocument();
  });

  it('lê os filtros da URL e os envia à API', async () => {
    const { chamadas } = mockarApi({ '/api/proposicoes': { itens: [resumo(1)], avisos: [] } });
    abrir('/proposicoes?casa=senado&periodo=7&tipo=PEC,PL&q=saude');
    await screen.findByText('PL 1/2026');
    const url = new URL(chamadas[0]!, 'http://x');
    expect(url.searchParams.get('casa')).toBe('senado');
    expect(url.searchParams.get('inicio')).toBe('2026-10-22');
    expect(url.searchParams.get('tipo')).toBe('PEC,PL');
    expect(url.searchParams.get('q')).toBe('saude');
    expect(
      screen.getByRole('checkbox', { name: /Proposta de Emenda à Constituição/ }),
    ).toBeChecked();
    expect(screen.getByRole('searchbox')).toHaveValue('saude');
  });

  it('atualiza a consulta ao mudar tipo, período e busca', async () => {
    vi.useRealTimers();
    const { chamadas } = mockarApi({ '/api/proposicoes': { itens: [resumo(1)], avisos: [] } });
    abrir();
    await screen.findByText('PL 1/2026');
    const u = userEvent.setup();
    await u.click(screen.getByRole('checkbox', { name: /Medida Provisória/ }));
    await waitFor(() => expect(chamadas.at(-1)).toContain('tipo=MPV'));
    await u.selectOptions(screen.getByLabelText('Período'), '90');
    await waitFor(() => expect(chamadas.at(-1)).toContain('limite=30'));
    expect(chamadas.at(-1)).toMatch(/inicio=\d{4}-\d{2}-\d{2}/);
    await u.type(screen.getByRole('searchbox'), 'escola{enter}');
    await waitFor(() => expect(chamadas.at(-1)).toContain('q=escola'));
    await u.click(screen.getByRole('button', { name: 'Câmara' }));
    await waitFor(() => expect(chamadas.at(-1)).toContain('casa=camara'));
  });

  it('"Carregar mais" aumenta o limite e some quando a lista acaba', async () => {
    vi.useRealTimers();
    const { chamadas } = mockarApi({
      '/api/proposicoes': () => {
        const limite = Number(new URL(chamadas.at(-1)!, 'http://x').searchParams.get('limite'));
        return { itens: lote(Math.min(limite, 45)), avisos: [] };
      },
    });
    abrir();
    await screen.findByText('PL 30/2026');
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: 'Carregar mais' }));
    await screen.findByText('PL 45/2026');
    expect(chamadas.at(-1)).toContain('limite=60');
    expect(screen.queryByRole('button', { name: /Carregar mais/ })).not.toBeInTheDocument();
  });

  it('não passa de 200 itens', async () => {
    vi.useRealTimers();
    const { chamadas } = mockarApi({
      '/api/proposicoes': () => {
        const limite = Number(new URL(chamadas.at(-1)!, 'http://x').searchParams.get('limite'));
        return { itens: lote(limite), avisos: [] };
      },
    });
    abrir();
    const u = userEvent.setup();
    for (const alvo of [60, 90, 120, 150, 180, 200]) {
      const b = await screen.findByRole('button', { name: 'Carregar mais' });
      await u.click(b);
      await waitFor(() => expect(chamadas.at(-1)).toContain(`limite=${alvo}`));
      await screen.findByText(`PL ${alvo}/2026`);
    }
    expect(screen.queryByRole('button', { name: /Carregar mais/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Mostrando os 200 projetos/)).toBeInTheDocument();
  });

  it('mostra estado vazio, aviso parcial e erro', async () => {
    mockarApi({
      '/api/proposicoes': {
        itens: [],
        avisos: [{ casa: 'senado', fonte: 'Senado', mensagem: 'O Senado não respondeu.' }],
      },
    });
    abrir();
    expect(await screen.findByText('Nenhum projeto encontrado')).toBeInTheDocument();
    expect(screen.getByText(/O Senado não respondeu/)).toBeInTheDocument();
  });

  it('mostra erro amigável com "Tentar de novo"', async () => {
    mockarApi({
      '/api/proposicoes': status(502, {
        erro: {
          codigo: 'FONTE_INDISPONIVEL',
          mensagem: 'A Câmara está fora do ar.',
          fonte: 'camara',
        },
      }),
    });
    abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent('A Câmara está fora do ar.');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});

const passo = (i: number): Tramitacao => ({
  data: `2026-09-${String((i % 28) + 1).padStart(2, '0')}`,
  sequencia: i,
  orgao: 'CCJC',
  descricao: `Passo número ${i}`,
  situacao: null,
  despacho: null,
});

const camara: Proposicao = {
  id: '2560355',
  casa: 'camara',
  tipo: 'PL',
  numero: 1234,
  ano: 2026,
  identificacao: 'PL 1234/2026',
  ementa: 'Dispõe sobre a merenda escolar.',
  ementaDetalhada: 'Altera a lei para garantir merenda.',
  dataApresentacao: '2026-10-01',
  situacaoAtual: 'Aguardando Designação de Relator',
  orgaoAtual: 'Comissão de Educação',
  autores: [{ nome: 'Fulana de Tal', tipo: 'Deputada', ordemAssinatura: 1, proponente: true }],
  tramitacao: [
    {
      data: '2026-10-01',
      sequencia: 1,
      orgao: 'Mesa',
      descricao: 'Apresentação',
      situacao: null,
      despacho: null,
    },
    {
      data: '2026-10-05',
      sequencia: 2,
      orgao: 'CE',
      descricao: 'Recebimento pela comissão',
      situacao: null,
      despacho: 'Regime de urgência (Art. 155)',
    },
  ],
  urlTextoIntegral: 'https://camara.example/texto.pdf',
  urlOficial: 'https://camara.example/pagina',
  resumo: 'Projeto de lei sobre merenda, apresentado por Fulana de Tal.',
  keywords: ['merenda'],
  temas: ['Educação'],
};

describe('PaginaDetalheProposicao', () => {
  const abrir = (rota: string) =>
    renderizar(
      <Routes>
        <Route path="/proposicoes/:casa/:id" element={<PaginaDetalheProposicao />} />
      </Routes>,
      rota,
    );

  it('mostra o detalhe completo da Câmara', async () => {
    mockarApi({ '/api/proposicoes/camara/2560355': camara });
    abrir('/proposicoes/camara/2560355');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'PL 1234/2026' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Projeto de Lei')).toBeInTheDocument();
    expect(screen.getByText(/Projeto de lei sobre merenda/)).toBeInTheDocument();
    expect(
      screen.getByText(/Só com informações oficiais|Montado só com informações oficiais/),
    ).toBeInTheDocument();
    expect(screen.getByText('Altera a lei para garantir merenda.')).toBeInTheDocument();
    expect(screen.getByText(/Na prática:/)).toBeInTheDocument();
    expect(screen.getByText('Fulana de Tal')).toBeInTheDocument();
    expect(screen.getByText('Educação')).toBeInTheDocument();
    expect(screen.getByText('merenda')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ler texto oficial/ })).toHaveAttribute(
      'href',
      'https://camara.example/texto.pdf',
    );
    expect(screen.getByRole('link', { name: /página oficial/ })).toHaveAttribute(
      'href',
      'https://camara.example/pagina',
    );
    expect(screen.getByRole('button', { name: /Ementa/ })).toBeInTheDocument();
    expect(screen.getByText(/Fonte: Câmara/)).toBeInTheDocument();
    const itens = within(screen.getByRole('list', { name: /Passos da tramitação/ })).getAllByRole(
      'listitem',
    );
    expect(itens[0]).toHaveTextContent('Recebimento pela comissão');
    expect(itens[1]).toHaveTextContent('Apresentação');
  });

  it('detalhe do Senado sem ementa detalhada nem resumo', async () => {
    mockarApi({
      '/api/proposicoes/senado/160005': {
        ...camara,
        id: '160005',
        casa: 'senado',
        tipo: 'PEC',
        identificacao: 'PEC 12/2026',
        ementaDetalhada: null,
        resumo: null,
        urlTextoIntegral: null,
        keywords: [],
        temas: [],
      },
    });
    abrir('/proposicoes/senado/160005');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'PEC 12/2026' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Proposta de Emenda à Constituição')).toBeInTheDocument();
    expect(screen.queryByText('Ementa detalhada')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Resumo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Ler texto oficial/ })).not.toBeInTheDocument();
    expect(screen.getByText(/texto oficial ainda não está disponível/)).toBeInTheDocument();
    expect(screen.getByText(/Fonte: Senado/)).toBeInTheDocument();
  });

  it('recolhe tramitação longa e mostra tudo sob demanda', async () => {
    mockarApi({
      '/api/proposicoes/camara/1': {
        ...camara,
        tramitacao: Array.from({ length: 55 }, (_, i) => passo(i + 1)),
      },
    });
    abrir('/proposicoes/camara/1');
    const lista = await screen.findByRole('list', { name: /Passos da tramitação/ });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(8);
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: 'Ver tudo (55 passos)' }));
    expect(within(lista).getAllByRole('listitem')).toHaveLength(55);
    expect(screen.getByRole('button', { name: /Mostrar só os mais recentes/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('mostra mensagem amigável no 404', async () => {
    mockarApi({
      '/api/proposicoes/camara/999': status(404, {
        erro: { codigo: 'nao_encontrado', mensagem: 'Não achamos.', fonte: 'api' },
      }),
    });
    abrir('/proposicoes/camara/999');
    expect(await screen.findByText('Não encontramos este projeto')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver todos os projetos' })).toHaveAttribute(
      'href',
      '/proposicoes',
    );
  });

  it('trata casa inválida como não encontrado, sem chamar a API', async () => {
    const { fetchFalso } = mockarApi({});
    abrir('/proposicoes/xyz/1');
    expect(await screen.findByText('Não encontramos este projeto')).toBeInTheDocument();
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('mostra erro com "Tentar de novo" quando a fonte falha', async () => {
    mockarApi({
      '/api/proposicoes/camara/5': status(502, {
        erro: {
          codigo: 'FONTE_INDISPONIVEL',
          mensagem: 'A Câmara está fora do ar.',
          fonte: 'camara',
        },
      }),
    });
    abrir('/proposicoes/camara/5');
    expect(await screen.findByRole('alert')).toHaveTextContent('A Câmara está fora do ar.');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});
