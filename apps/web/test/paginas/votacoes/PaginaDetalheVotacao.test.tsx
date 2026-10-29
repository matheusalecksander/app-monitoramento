import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Voto, VotacaoDetalhada } from '@/api';
import { PaginaDetalheVotacao } from '@/paginas/PaginaDetalheVotacao';
import { mockarApi, renderizar, status } from '../../util';

const voto = (id: string, nome: string, partido: string, uf: string, v: string): Voto => ({
  parlamentar: { id, casa: 'camara', nome, partido, uf, fotoUrl: null },
  voto: v,
  votoExplicado: null,
});

const base: VotacaoDetalhada = {
  id: '2236186-60',
  casa: 'camara',
  data: '2026-10-28T16:00',
  descricao: 'Aprovada a urgência para o PL 703/2022',
  resultado: 'aprovada',
  nominal: true,
  placar: { sim: 2, nao: 1, abstencao: 0, outros: 1 },
  proposicao: {
    id: '99',
    casa: 'camara',
    tipo: 'PL',
    numero: 703,
    ano: 2022,
    identificacao: 'PL 703/2022',
    ementa: 'Dispõe sobre a merenda.',
  },
  tipoVotacao: 'nominal',
  mensagem: null,
  votos: [
    voto('1', 'Ana Souza', 'PT', 'SP', 'Sim'),
    voto('2', 'Bruno Lima', 'PL', 'RJ', 'Não'),
    voto('3', 'Carla Alves', 'PT', 'BA', 'Sim'),
    voto('4', 'Arthur Lira', 'PP', 'AL', 'Artigo 17'),
  ],
  orientacoes: [{ partidoOuBloco: 'PT', orientacao: 'Sim' }],
};

function tela(rota: string) {
  return renderizar(
    <Routes>
      <Route path="/votacoes/:casa/:id" element={<PaginaDetalheVotacao />} />
    </Routes>,
    rota,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('PaginaDetalheVotacao', () => {
  it('nominal: resultado, placar, orientação, proposição e votos', async () => {
    mockarApi({ '/api/votacoes/camara/2236186-60': base });
    tela('/votacoes/camara/2236186-60');
    expect(
      await screen.findByRole('heading', { level: 1, name: base.descricao! }),
    ).toBeInTheDocument();
    expect(screen.getByText('Aprovada')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Placar: Sim 2, Não 1/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Como cada partido orientou' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'PL 703/2022' })).toHaveAttribute(
      'href',
      '/proposicoes/camara/99',
    );
    expect(screen.getByRole('link', { name: 'Ana Souza' })).toHaveAttribute(
      'href',
      '/parlamentar/camara/1',
    );
    expect(screen.getAllByText('Presidente da sessão (não vota)').length).toBeGreaterThan(0);
    expect(screen.getByText(/Fonte:/)).toBeInTheDocument();
  });

  it('nominal: filtra por nome, partido, UF e voto', async () => {
    mockarApi({ '/api/votacoes/camara/2236186-60': base });
    tela('/votacoes/camara/2236186-60');
    await screen.findByRole('link', { name: 'Ana Souza' });

    await userEvent.type(screen.getByLabelText('Buscar por nome'), 'bruno');
    expect(screen.queryByRole('link', { name: 'Ana Souza' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bruno Lima' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));

    await userEvent.selectOptions(screen.getByLabelText('Partido'), 'PT');
    expect(screen.getAllByRole('link', { name: /Ana Souza|Carla Alves/ })).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Bruno Lima' })).not.toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('UF'), 'BA');
    expect(screen.queryByRole('link', { name: 'Ana Souza' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Carla Alves' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    await userEvent.selectOptions(screen.getByLabelText('Voto'), 'Não');
    expect(screen.getByText(/Mostrando 1 de 4 registros/)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Buscar por nome'), 'zzz');
    expect(screen.getByText('Nenhum parlamentar com esses filtros')).toBeInTheDocument();
  });

  it('Senado nominal: sem seção de orientação dos partidos', async () => {
    mockarApi({
      '/api/votacoes/senado/591273-7108': {
        ...base,
        id: '591273-7108',
        casa: 'senado',
        orientacoes: [],
      },
    });
    tela('/votacoes/senado/591273-7108');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByText('Como cada partido orientou')).not.toBeInTheDocument();
    expect(await screen.findByText(/Fonte: Senado Federal/)).toBeInTheDocument();
  });

  it('simbólica: aviso exato, card explicativo, sem placar nem lista', async () => {
    mockarApi({
      '/api/votacoes/camara/2620905-56': {
        ...base,
        id: '2620905-56',
        nominal: false,
        tipoVotacao: 'simbolica',
        mensagem: 'Votação simbólica: não há registro de como cada parlamentar votou.',
        placar: { sim: 0, nao: 0, abstencao: 0, outros: 0 },
        votos: [],
        orientacoes: [],
      },
    });
    tela('/votacoes/camara/2620905-56');
    expect(
      await screen.findByText('Votação simbólica: não há registro de como cada parlamentar votou.'),
    ).toBeInTheDocument();
    expect(screen.getByText('O que é votação simbólica?')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Placar/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Buscar por nome')).not.toBeInTheDocument();
  });

  it('secreta: selo "Votou", sem filtro de voto e sem placar sem totais', async () => {
    const votou = (id: string, nome: string): Voto => ({
      parlamentar: { id, casa: 'senado', nome, partido: 'MDB', uf: 'PA', fotoUrl: null },
      voto: 'Votou',
      votoExplicado: null,
    });
    mockarApi({
      '/api/votacoes/senado/586477-7104': {
        ...base,
        id: '586477-7104',
        casa: 'senado',
        nominal: false,
        tipoVotacao: 'secreta',
        mensagem:
          'Votação secreta: o Senado informa quantos senadores votaram, mas não como cada um votou.',
        placar: { sim: 0, nao: 0, abstencao: 0, outros: 2 },
        votos: [votou('7', 'Senadora A'), votou('8', 'Senador B')],
        orientacoes: [],
      },
    });
    tela('/votacoes/senado/586477-7104');
    expect(await screen.findByText(/Votação secreta: o Senado informa/)).toBeInTheDocument();
    expect(screen.getAllByText('Votou')).toHaveLength(2);
    expect(screen.queryByLabelText('Voto')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Placar/ })).not.toBeInTheDocument();
    expect(screen.getByText(/2 senadores votaram/)).toBeInTheDocument();
  });

  it('secreta com totais oficiais mostra o placar', async () => {
    mockarApi({
      '/api/votacoes/senado/586477-7104': {
        ...base,
        casa: 'senado',
        id: '586477-7104',
        nominal: false,
        tipoVotacao: 'secreta',
        mensagem: 'Votação secreta: x',
        placar: { sim: 40, nao: 20, abstencao: 1, outros: 0 },
        votos: [],
        orientacoes: [],
      },
    });
    tela('/votacoes/senado/586477-7104');
    expect(await screen.findByRole('img', { name: /Placar: Sim 40/ })).toBeInTheDocument();
  });

  it('404 mostra mensagem amigável com link para a lista', async () => {
    mockarApi({
      '/api/votacoes/camara/0-0': status(404, {
        erro: { codigo: 'nao_encontrado', mensagem: 'Votação não encontrada.', fonte: 'api' },
      }),
    });
    tela('/votacoes/camara/0-0');
    expect(await screen.findByText('Não encontramos essa votação')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver a lista de votações' })).toHaveAttribute(
      'href',
      '/votacoes',
    );
  });

  it('casa inválida na URL também cai no 404 amigável', () => {
    mockarApi({});
    tela('/votacoes/xyz/1');
    expect(screen.getByText('Não encontramos essa votação')).toBeInTheDocument();
  });

  it('erro de servidor mostra "Tentar de novo"', async () => {
    mockarApi({
      '/api/votacoes/camara/1-1': status(502, {
        erro: {
          codigo: 'FONTE_INDISPONIVEL',
          mensagem: 'A Câmara não respondeu.',
          fonte: 'camara',
        },
      }),
    });
    tela('/votacoes/camara/1-1');
    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText('A Câmara não respondeu.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});
