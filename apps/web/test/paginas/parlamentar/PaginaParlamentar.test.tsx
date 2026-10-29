import { screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Parlamentar, PresencaParlamentar, VotosParlamentar } from '@/api';
import { PaginaParlamentar } from '@/paginas/PaginaParlamentar';
import { mockarApi, renderizar, status } from '../../util';

const deputado: Parlamentar = {
  id: '209787',
  casa: 'camara',
  nome: 'Marina Souza',
  partido: 'ALFA',
  uf: 'MG',
  fotoUrl: null,
  email: 'dep.marina@camara.leg.br',
  situacao: 'Exercício',
  urlOficial: 'https://www.camara.leg.br/deputados/209787',
  detalhes: {
    nomeCivil: 'Marina Souza',
    dataNascimento: null,
    municipioNascimento: null,
    ufNascimento: null,
    condicaoEleitoral: null,
    redesSociais: [],
    gabinete: { sala: '10', predio: '4', telefone: '(61) 3215-5001', email: null },
  },
};
const senador: Parlamentar = {
  ...deputado,
  id: '6335',
  casa: 'senado',
  nome: 'Paulo Lima',
  partido: 'BETA',
  uf: 'PR',
  email: null,
  urlOficial: 'https://www25.senado.leg.br/6335',
  detalhes: undefined,
};

const presencaCamara: PresencaParlamentar = {
  casa: 'camara',
  periodo: { inicio: '2026-09-29', fim: '2026-10-29' },
  sessoesNoPeriodo: 25,
  presencas: 23,
  ausencias: 2,
  percentual: 92,
  eventos: [
    {
      id: 'e1',
      casa: 'camara',
      inicio: '2026-10-20T14:00',
      fim: null,
      tipo: 'Sessão Deliberativa',
      descricao: 'Sessão Deliberativa Extraordinária do Plenário',
      local: null,
      situacao: null,
      pauta: [],
    },
  ],
  metodologia: 'Texto de metodologia da Câmara vindo da API.',
};
const presencaSenado: PresencaParlamentar = {
  casa: 'senado',
  periodo: { inicio: '2026-09-29', fim: '2026-10-29' },
  sessoesNoPeriodo: 35,
  presencas: 31,
  ausencias: 2,
  ausenciasJustificadas: 2,
  sessoesComAfastamento: 3,
  percentual: 88.6,
  eventos: [],
  metodologia: 'Texto de metodologia do Senado vindo da API.',
  sessoes: [
    { codigoSessao: 's1', data: '2026-10-20', situacao: 'presente' },
    { codigoSessao: 's2', data: '2026-10-21', situacao: 'ausenteJustificada' },
    { codigoSessao: 's3', data: '2026-10-22', situacao: 'afastado' },
  ],
};
const votos: VotosParlamentar = {
  casa: 'camara',
  periodo: { inicio: '2026-09-29', fim: '2026-10-29' },
  votacoesNoPeriodo: 4,
  itens: [
    {
      votacao: {
        id: '2236186-60',
        casa: 'camara',
        data: '2026-10-28T16:00',
        descricao: 'Aprovado o requerimento de urgência do PL 703/2022',
        resultado: 'aprovada',
        nominal: true,
        placar: { sim: 1, nao: 0, abstencao: 0, outros: 0 },
        proposicao: null,
      },
      voto: {
        parlamentar: {
          id: '209787',
          casa: 'camara',
          nome: 'Marina Souza',
          partido: 'ALFA',
          uf: 'MG',
          fotoUrl: null,
        },
        voto: 'Sim',
        votoExplicado: null,
      },
    },
  ],
  avisos: [],
};

function Local() {
  const l = useLocation();
  return <p data-testid="url">{l.pathname + l.search}</p>;
}
function Pagina() {
  return (
    <>
      <Routes>
        <Route path="/parlamentar/:casa/:id" element={<PaginaParlamentar />} />
      </Routes>
      <Local />
    </>
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('PaginaParlamentar', () => {
  it('mostra o cabeçalho com nome, partido, UF, Casa, contato e link oficial', async () => {
    mockarApi({
      '/api/parlamentares/camara/209787': deputado,
      '/api/parlamentares/camara/209787/presenca': presencaCamara,
    });
    renderizar(<Pagina />, '/parlamentar/camara/209787');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Marina Souza' }),
    ).toBeInTheDocument();
    expect(screen.getByText('ALFA · MG')).toBeInTheDocument();
    expect(screen.getByText('Câmara')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Iniciais de Marina Souza' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'dep.marina@camara.leg.br' })).toHaveAttribute(
      'href',
      'mailto:dep.marina@camara.leg.br',
    );
    expect(screen.getByRole('link', { name: '(61) 3215-5001' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Página oficial/ })).toHaveAttribute(
      'href',
      'https://www.camara.leg.br/deputados/209787',
    );
    expect(screen.getByRole('button', { name: /Compartilhar/ })).toBeInTheDocument();
  });

  it('troca de aba pela URL e pelo clique, guardando ?aba=', async () => {
    const user = userEvent.setup();
    mockarApi({
      '/api/parlamentares/camara/209787': deputado,
      '/api/parlamentares/camara/209787/presenca': presencaCamara,
      '/api/parlamentares/camara/209787/votos': votos,
    });
    renderizar(<Pagina />, '/parlamentar/camara/209787?aba=votos');
    expect(await screen.findByRole('tab', { name: 'Votos', selected: true })).toBeInTheDocument();
    expect(await screen.findByText(/requerimento de urgência/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Projetos' }));
    expect(screen.getByTestId('url')).toHaveTextContent('aba=projetos');
    expect(screen.getByText('Projetos de autoria ainda não disponíveis aqui')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Presença' }));
    expect(await screen.findByText('92%')).toBeInTheDocument();
    expect(screen.getByTestId('url')).not.toHaveTextContent('aba=');
  });

  it('presença da Câmara: percentual da API, sessões e aviso sobre licenças', async () => {
    const { chamadas } = mockarApi({
      '/api/parlamentares/camara/209787': deputado,
      '/api/parlamentares/camara/209787/presenca': presencaCamara,
    });
    renderizar(<Pagina />, '/parlamentar/camara/209787');
    expect(await screen.findByText('92%')).toBeInTheDocument();
    expect(screen.getByText('Presença em sessões do Plenário')).toBeInTheDocument();
    expect(screen.getByText(/Registrou presença em 23 de 25/)).toBeInTheDocument();
    expect(screen.getByText(/Licenças e afastamentos não são descontados/)).toBeInTheDocument();
    expect(screen.getByText('Texto de metodologia da Câmara vindo da API.')).toBeInTheDocument();
    expect(screen.getByText(/Não compare o percentual/)).toBeInTheDocument();
    expect(screen.getByText('Sessão Deliberativa Extraordinária do Plenário')).toBeInTheDocument();
    expect(screen.getByText(/Fonte: Câmara dos Deputados/)).toBeInTheDocument();
    const chamada = chamadas.find((c) => c.includes('/presenca'))!;
    const q = new URL(chamada, 'http://x').searchParams;
    expect(q.get('inicio')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(q.get('fim')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('presença do Senado: barra com justificadas separadas e aviso de não oficial', async () => {
    mockarApi({
      '/api/parlamentares/senado/6335': senador,
      '/api/parlamentares/senado/6335/presenca': presencaSenado,
    });
    renderizar(<Pagina />, '/parlamentar/senado/6335');
    expect(await screen.findByText('88,6%')).toBeInTheDocument();
    expect(screen.getByText(/Indicador de presença em/)).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Votou 31, Ausência justificada 2, Ausente 2/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/contam como falta/)).toBeInTheDocument();
    expect(screen.getByText(/Licenças e afastamentos ficam fora da conta/)).toBeInTheDocument();
    expect(screen.getByText('Não é a frequência oficial')).toBeInTheDocument();
    expect(screen.getByText('Texto de metodologia do Senado vindo da API.')).toBeInTheDocument();
    expect(screen.getAllByText('Ausência justificada').length).toBeGreaterThan(0);
    expect(screen.getByText('Licença ou afastamento (fora da conta)')).toBeInTheDocument();
  });

  it('troca o período por atalho e por intervalo personalizado', async () => {
    const user = userEvent.setup();
    const { chamadas } = mockarApi({
      '/api/parlamentares/camara/209787': deputado,
      '/api/parlamentares/camara/209787/presenca': presencaCamara,
    });
    renderizar(<Pagina />, '/parlamentar/camara/209787');
    await screen.findByText('92%');
    await user.click(screen.getByRole('button', { name: 'Últimos 90 dias' }));
    expect(screen.getByTestId('url')).toHaveTextContent('dias=90');
    await waitFor(() => expect(chamadas.filter((c) => c.includes('/presenca'))).toHaveLength(2));

    await user.click(screen.getByRole('button', { name: 'Escolher datas' }));
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-10-10' } });
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-10-05' } });
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('A data inicial não pode ser depois');

    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-10-20' } });
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.getByTestId('url')).toHaveTextContent('inicio=2026-10-10&fim=2026-10-20');
    await waitFor(() =>
      expect(chamadas.some((c) => c.includes('inicio=2026-10-10&fim=2026-10-20'))).toBe(true),
    );
  });

  it('votos: lista com selo, link da votação, limite de 90 dias na Câmara e avisos parciais', async () => {
    const user = userEvent.setup();
    mockarApi({
      '/api/parlamentares/camara/209787': deputado,
      '/api/parlamentares/camara/209787/votos': {
        ...votos,
        avisos: [{ casa: 'camara', fonte: 'x', mensagem: 'Algumas votações não carregaram.' }],
      },
    });
    renderizar(<Pagina />, '/parlamentar/camara/209787?aba=votos');
    expect(await screen.findByText('Sim')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver a votação' })).toHaveAttribute(
      'href',
      '/votacoes/camara/2236186-60',
    );
    expect(screen.getByText('Algumas votações não carregaram.')).toBeInTheDocument();
    expect(screen.getByText(/no máximo 90 dias/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Escolher datas' }));
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-01-01' } });
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-10-01' } });
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('no máximo 90 dias');
  });

  it('votos do Senado sem registros mostra estado vazio', async () => {
    mockarApi({
      '/api/parlamentares/senado/6335': senador,
      '/api/parlamentares/senado/6335/votos': {
        ...votos,
        casa: 'senado',
        itens: [],
        votacoesNoPeriodo: 0,
      },
    });
    renderizar(<Pagina />, '/parlamentar/senado/6335?aba=votos');
    expect(await screen.findByText('Nenhum voto registrado no período')).toBeInTheDocument();
  });

  it('projetos: explica que não há filtro por autor e leva à página oficial', async () => {
    mockarApi({ '/api/parlamentares/senado/6335': senador });
    renderizar(<Pagina />, '/parlamentar/senado/6335?aba=projetos');
    const vazio = (
      await screen.findByText('Projetos de autoria ainda não disponíveis aqui')
    ).closest('div')!;
    expect(within(vazio).getByRole('link', { name: /Abrir a página oficial/ })).toHaveAttribute(
      'href',
      'https://www25.senado.leg.br/6335',
    );
  });

  it('404 vira "Parlamentar não encontrado"', async () => {
    mockarApi({
      '/api/parlamentares/camara/999': status(404, {
        erro: { codigo: 'nao_encontrado', mensagem: 'Parlamentar não encontrado.', fonte: 'api' },
      }),
    });
    renderizar(<Pagina />, '/parlamentar/camara/999');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Parlamentar não encontrado' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Buscar pelo nome/ })).toBeInTheDocument();
  });

  it('Casa inválida na URL também vira "não encontrado", sem chamar a API', () => {
    const { fetchFalso } = mockarApi({});
    renderizar(<Pagina />, '/parlamentar/outra/1');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Parlamentar não encontrado' }),
    ).toBeInTheDocument();
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('erro do servidor mostra mensagem amigável e "Tentar de novo"', async () => {
    mockarApi({
      '/api/parlamentares/camara/209787': status(502, {
        erro: {
          codigo: 'FONTE_INDISPONIVEL',
          mensagem: 'A Câmara não respondeu agora.',
          fonte: 'camara',
        },
      }),
    });
    renderizar(<Pagina />, '/parlamentar/camara/209787');
    expect(await screen.findByText('A Câmara não respondeu agora.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });

  it('erro só na presença não derruba o cabeçalho', async () => {
    mockarApi({
      '/api/parlamentares/camara/209787': deputado,
      '/api/parlamentares/camara/209787/presenca': status(502, {
        erro: { codigo: 'FONTE_INDISPONIVEL', mensagem: 'Sem resposta da fonte.', fonte: 'camara' },
      }),
    });
    renderizar(<Pagina />, '/parlamentar/camara/209787');
    expect(await screen.findByText('Sem resposta da fonte.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Marina Souza' })).toBeInTheDocument();
  });

  it('mostra "Carregando" enquanto busca', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );
    renderizar(<Pagina />, '/parlamentar/camara/209787');
    expect(screen.getByText('Carregando')).toBeInTheDocument();
  });
});
