import { describe, expect, it } from 'vitest';
import {
  calcularPlacar,
  montarResumoOficial,
  normalizarAfastamento,
  normalizarProposicaoDetalhe,
  normalizarProposicaoLegada,
  normalizarProposicaoResumoDeProcesso,
  normalizarProposicaoResumoLegado,
  normalizarSenador,
  normalizarSenadorDetalhe,
  normalizarSessaoAgenda,
  normalizarVotacao,
  normalizarVotos,
  separarIndexacao,
} from '../../src/clients/senado/normalizadores.js';
import type {
  MateriaPesquisaDto,
  ProcessoListaSenadoDto,
  RespostaAfastadosDto,
  RespostaAgendaDto,
  RespostaLicencasDto,
  RespostaDetalheSenadorDto,
  RespostaListaSenadoresDto,
  RespostaPesquisaMateriaDto,
  VotoSenadoDto,
  VotacaoSenadoDto,
} from '../../src/clients/senado/tipos.js';
import { toArray } from '../../src/clients/senado/util.js';
import { fixture } from './helpers.js';

const votacoes = (): VotacaoSenadoDto[] => fixture('votacoes');

describe('normalizarSenador', () => {
  it('mapeia a lista de senadores em exercício', () => {
    const r = fixture<RespostaListaSenadoresDto>('senadores-lista');
    const itens = toArray(r.ListaParlamentarEmExercicio?.Parlamentares?.Parlamentar);
    const p = normalizarSenador(itens[0]!);
    expect(p).toEqual({
      id: '5672',
      casa: 'senado',
      nome: 'Alan Rick',
      partido: 'REPUBLICANOS',
      uf: 'AC',
      fotoUrl: 'https://www.senado.leg.br/senadores/img/fotos-oficiais/senador5672.jpg',
      email: 'sen.alanrick@senado.leg.br',
      situacao: 'Em exercício (Titular)',
      urlOficial: 'https://www25.senado.leg.br/web/senadores/senador/-/perfil/5672',
    });
  });
  it('aceita só a identificação e situação explícita', () => {
    const r = fixture<RespostaAfastadosDto>('senadores-afastados');
    const itens = toArray(r.AfastamentoAtual?.Parlamentares?.Parlamentar);
    const p = normalizarSenador(itens[0]!, { situacao: 'Fora de exercício' });
    expect(p.id).toBe('6366');
    expect(p.uf).toBe('PB');
    expect(p.situacao).toBe('Fora de exercício');
  });
});

describe('normalizarSenadorDetalhe', () => {
  it('traz dados pessoais e contato, com datas ISO', () => {
    const p = normalizarSenadorDetalhe(
      fixture<RespostaDetalheSenadorDto>('senador-detalhe').DetalheParlamentar!.Parlamentar!,
    );
    expect(p.id).toBe('5012');
    expect(p.casa).toBe('senado');
    expect(p.nome).toBe('Randolfe Rodrigues');
    expect(p.partido).toBe('PT');
    expect(p.uf).toBe('AP');
    expect(p.detalhes?.nomeCivil).toBe('Randolph Frederich Rodrigues Alves');
    expect(p.detalhes?.dataNascimento).toBe('1972-11-06');
    expect(p.detalhes?.municipioNascimento).toBe('Garanhuns');
    expect(p.detalhes?.ufNascimento).toBe('PE');
    expect(p.detalhes?.gabinete?.telefone).toBe('33036777');
    expect(p.detalhes?.redesSociais).toEqual(['https://www.facebook.com/randolferodrigues']);
  });
});

describe('normalizarAfastamento', () => {
  it('mapeia licenças e mantém datas ISO', () => {
    const r = fixture<RespostaLicencasDto>('senador-licencas');
    const itens = toArray(r.LicencaParlamentar?.Parlamentar?.Licencas?.Licenca);
    expect(normalizarAfastamento(itens[0]!)).toEqual({
      id: '23579',
      inicio: '2025-05-20',
      fim: '2025-05-20',
      sigla: 'LICENCA_ATIVIDADE_PARLAMENTAR',
      descricao: 'Missão política ou cultural de interesse parlamentar',
    });
  });
  it('mantém fim nulo quando a licença está em aberto', () => {
    expect(normalizarAfastamento({ Codigo: '1', DataInicio: '2026-01-01' }).fim).toBeNull();
  });
});

describe('normalizarSessaoAgenda', () => {
  it('converte a sessão do dia com itens de pauta', () => {
    const s = toArray(fixture<RespostaAgendaDto>('agenda-dia').AgendaPlenario?.Sessoes?.Sessao)[0]!;
    const e = normalizarSessaoAgenda(s);
    expect(e.id).toBe('593614');
    expect(e.casa).toBe('senado');
    expect(e.inicio).toBe('2026-10-28T16:00');
    expect(e.tipo).toBe('Sessão deliberativa extraordinária');
    expect(e.local).toBe('Plenário do Senado Federal');
    expect(e.situacao).toBe('Encerrada');
    expect(e.pauta).toHaveLength(4);
    expect(e.pauta[0]).toMatchObject({
      ordem: 1,
      topico: 'Extrapauta',
      regime: 'Votação, em turno único',
      proposicao: {
        id: '176127',
        tipo: 'RQS',
        numero: 732,
        ano: 2026,
        identificacao: 'RQS 732/2026',
      },
    });
    expect(e.pauta[1]?.regime).toBeNull(); // "-" vira null
  });
  it('sessões sem matérias ficam com pauta vazia; evento especial usa a descrição do evento', () => {
    const sessoes = toArray(
      fixture<RespostaAgendaDto>('agenda-mes').AgendaPlenario?.Sessoes?.Sessao,
    );
    const especial = normalizarSessaoAgenda(sessoes.find((s) => s.Evento)!);
    expect(especial.pauta).toEqual([]);
    expect(especial.descricao).toBe('Homenagear os 45 anos da Associação do Senhor Jesus.');
    const semHora = normalizarSessaoAgenda({ Data: '20261028', CodigoSessao: '9' });
    expect(semHora.inicio).toBe('2026-10-28');
  });
  it('aceita uma única matéria como objeto', () => {
    const e = normalizarSessaoAgenda({
      Data: '2026-10-28',
      CodigoSessao: '1',
      Materias: {
        Materia: {
          CodigoMateria: '5',
          DescricaoIdentificacaoMateria: 'PL 1/2026',
          SiglaMateria: 'PL',
          NumeroMateria: '00001',
          AnoMateria: '2026',
        },
      },
    });
    expect(e.pauta).toHaveLength(1);
    expect(e.pauta[0]?.proposicao?.numero).toBe(1);
  });
});

describe('normalizarVotacao e normalizarVotos', () => {
  it('votação nominal: resultado, placar contado dos votos e proposição', () => {
    const v = normalizarVotacao(votacoes()[0]!);
    expect(v.id).toBe('591267-7106');
    expect(v.casa).toBe('senado');
    expect(v.data).toBe('2026-10-14');
    expect(v.resultado).toBe('aprovada');
    expect(v.nominal).toBe(true);
    // fixture enxuta: Sim (5672, 5973), Não (6341); P-NRV e Presidente = outros; AP e LS não contam
    expect(v.placar).toEqual({ sim: 2, nao: 1, abstencao: 0, outros: 2 });
    expect(v.proposicao).toMatchObject({
      id: '174386',
      tipo: 'PEC',
      numero: 221,
      ano: 2019,
      identificacao: 'PEC 221/2019',
    });
  });
  it('votos trazem voto e explicação', () => {
    const votos = normalizarVotos(votacoes()[0]!);
    expect(votos).toHaveLength(7);
    const alan = votos.find((x) => x.parlamentar.id === '5672')!;
    expect(alan).toMatchObject({ voto: 'Sim', votoExplicado: 'Votou a favor.' });
    expect(alan.parlamentar).toMatchObject({
      casa: 'senado',
      nome: 'Alan Rick',
      partido: 'REPUBLICANOS',
      uf: 'AC',
    });
    expect(votos.find((x) => x.voto === 'P-NRV')?.votoExplicado).toMatch(/não registrou voto/i);
    expect(votos.find((x) => x.voto === 'NCom')).toBeUndefined();
  });
  it('votação secreta: nominal false, sem votos individuais e placar pelos totais oficiais', () => {
    const secreta = votacoes().find((v) => v.votacaoSecreta === 'S')!;
    const v = normalizarVotacao(secreta);
    expect(v.nominal).toBe(false);
    expect(normalizarVotos(secreta)).toEqual([]);
    expect(v.placar.sim).toBe(53);
    expect(v.placar.nao).toBe(16);
  });
  it('sem votos => nominal false; resultado ausente => indefinido', () => {
    const base = votacoes()[0]!;
    const v = normalizarVotacao({ ...base, votos: undefined, resultadoVotacao: null });
    expect(v.nominal).toBe(false);
    expect(v.resultado).toBe('indefinido');
    expect(normalizarVotacao({ ...base, resultadoVotacao: 'R' }).resultado).toBe('rejeitada');
  });
  it('lista de 1 voto como objeto é aceita', () => {
    const base = votacoes()[0]!;
    const unico = { ...base, votos: toArray(base.votos)[0] as VotoSenadoDto };
    expect(normalizarVotos(unico)).toHaveLength(1);
    expect(calcularPlacar(unico).sim).toBe(1);
  });
});

describe('proposições', () => {
  it('resumo a partir da listagem /processo', () => {
    const p = normalizarProposicaoResumoDeProcesso(
      fixture<ProcessoListaSenadoDto[]>('processos')[0]!,
    );
    expect(p).toMatchObject({
      id: '175895',
      casa: 'senado',
      tipo: 'PL',
      numero: 5503,
      ano: 2026,
      identificacao: 'PL 5503/2026',
    });
    expect(p.ementa).toMatch(/Lei Orgânica da Saúde/);
  });
  it('resumo a partir da pesquisa legada /materia', () => {
    const m = toArray(
      fixture<RespostaPesquisaMateriaDto>('materia-pesquisa').PesquisaBasicaMateria?.Materias
        ?.Materia,
    )[0] as MateriaPesquisaDto;
    expect(normalizarProposicaoResumoLegado(m)).toMatchObject({
      id: '175895',
      tipo: 'PL',
      numero: 5503,
      ano: 2026,
    });
  });
  it('detalhe: autores, situação, órgão, link do texto e tramitação', () => {
    const p = normalizarProposicaoDetalhe(fixture('processo-detalhe'));
    expect(p.id).toBe('175895');
    expect(p.casa).toBe('senado');
    expect(p.tipo).toBe('PL');
    expect(p.numero).toBe(5503);
    expect(p.ano).toBe(2026);
    expect(p.identificacao).toBe('PL 5503/2026');
    expect(p.dataApresentacao).toBe('2026-10-01');
    expect(p.situacaoAtual).toBe('Aguardando despacho');
    expect(p.orgaoAtual).toBe('PLEN');
    expect(p.autores[0]).toMatchObject({
      nome: 'Dra. Eudócia (PSDB/AL)',
      tipo: 'SENADOR',
      ordemAssinatura: 1,
    });
    expect(p.urlTextoIntegral).toMatch(
      /^https:\/\/legis\.senado\.gov\.br\/sdleg-getter\/dadosabertos\/documento\//,
    );
    expect(p.urlOficial).toBe(
      'https://www25.senado.leg.br/web/atividade/materias/-/materia/175895',
    );
    expect(p.ementaDetalhada).toBeNull();
    expect(p.keywords).toContain('lei organica da saude');
    expect(p.keywords).toContain('sistema unico de saude (sus)');
    expect(p.temas).toContain('Saúde Pública');
    expect(p.tramitacao.length).toBeGreaterThan(0);
    expect(p.tramitacao[0]).toMatchObject({ sequencia: 1, data: '2026-10-01' });
  });
  it('tramitação vem em ordem cronológica, com datas ISO e situação explicada', () => {
    const p = normalizarProposicaoDetalhe(fixture('processo-pec-detalhe'));
    const datas = p.tramitacao.map((t) => t.data!);
    expect([...datas].sort()).toEqual(datas);
    expect(p.tramitacao.map((t) => t.sequencia)).toEqual(p.tramitacao.map((_, i) => i + 1));
    expect(datas.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))).toBe(true);
    expect(p.tramitacao.some((t) => t.situacao)).toBe(true);
    expect(p.situacaoAtual).toBe('Transformada em norma jurídica');
  });
  it('detalhe legado (/materia) monta a mesma estrutura', () => {
    const detalhe = {
      DetalheMateria: {
        Materia: {
          IdentificacaoMateria: {
            CodigoMateria: '9',
            SiglaSubtipoMateria: 'PL',
            NumeroMateria: '00009',
            AnoMateria: '2026',
            DescricaoIdentificacaoMateria: 'PL 9/2026',
          },
          DadosBasicosMateria: {
            EmentaMateria: 'Dispõe sobre algo',
            IndexacaoMateria: ' TESTE ,  OUTRO .',
            Autor: 'Senador X',
            DataApresentacao: '2026-02-03',
          },
          Classificacoes: { Classificacao: { DescricaoClasse: 'Tema único' } },
        },
      },
    };
    const mov = {
      MovimentacaoMateria: {
        Materia: {
          Autuacoes: {
            Autuacao: {
              SituacoesAtuais: { SituacaoAtual: { DescricaoSituacao: 'EM TRAMITAÇÃO' } },
              InformesLegislativos: {
                InformeLegislativo: [
                  {
                    Data: '2026-02-04 10:00:00',
                    Descricao: 'Lido',
                    Colegiado: { SiglaColegiado: 'CCJ' },
                  },
                ],
              },
            },
          },
        },
      },
    };
    const p = normalizarProposicaoLegada(detalhe, mov, 'http://exemplo/doc.pdf');
    expect(p).toMatchObject({
      id: '9',
      numero: 9,
      ano: 2026,
      situacaoAtual: 'Em tramitação',
      orgaoAtual: 'CCJ',
      urlTextoIntegral: 'https://exemplo/doc.pdf',
      dataApresentacao: '2026-02-03',
    });
    expect(p.temas).toEqual(['Tema único']);
    expect(p.keywords).toEqual(['teste', 'outro']);
    expect(p.tramitacao).toEqual([
      {
        data: '2026-02-04',
        sequencia: 1,
        orgao: 'CCJ',
        descricao: 'Lido',
        situacao: null,
        despacho: null,
      },
    ]);
  });
});

describe('resumo com dados oficiais', () => {
  it('inclui ementa, tema, indexação, autoria e situação', () => {
    const p = normalizarProposicaoDetalhe(fixture('processo-detalhe'));
    expect(p.resumo).toContain(p.ementa!);
    expect(p.resumo).toContain('Tema: Saúde Pública');
    expect(p.resumo).toContain('Assuntos indexados:');
    expect(p.resumo).toContain('Autoria: Dra. Eudócia (PSDB/AL).');
    expect(p.resumo).toContain('Situação atual: Aguardando despacho (órgão: PLEN).');
  });
  it('omite o que não existe e devolve null sem nenhum dado', () => {
    const vazio = {
      identificacao: 'X 1/2026',
      ementa: null,
      ementaDetalhada: null,
      keywords: [],
      temas: [],
      autores: [],
      situacaoAtual: null,
      orgaoAtual: null,
    };
    expect(montarResumoOficial(vazio)).toBeNull();
    expect(montarResumoOficial({ ...vazio, ementa: 'Texto curto' })).toBe('Texto curto.');
  });
  it('indexação vira lista de termos', () => {
    expect(separarIndexacao(' ALTERAÇÃO ,  LEI FEDERAL ,  CANCER .')).toEqual([
      'alteração',
      'lei federal',
      'cancer',
    ]);
    expect(separarIndexacao(null)).toEqual([]);
  });
});
