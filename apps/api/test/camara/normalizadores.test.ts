import { describe, expect, it } from 'vitest';
import {
  calcularPlacar,
  identificacaoProposicao,
  normalizarEvento,
  normalizarItemPauta,
  normalizarParlamentar,
  normalizarParlamentarDetalhe,
  normalizarProposicao,
  normalizarVotacao,
  normalizarVoto,
  resultadoDaAprovacao,
  separarKeywords,
} from '../../src/clients/camara/normalizadores.js';
import { fixture } from './util.js';

describe('normalizadores da Câmara', () => {
  it('normaliza parlamentar da lista', () => {
    const d = fixture<{ dados: never[] }>('deputados').dados[0]!;
    expect(normalizarParlamentar(d)).toEqual({
      id: '204379',
      casa: 'camara',
      nome: 'Acácio Favacho',
      partido: 'MDB',
      uf: 'AP',
      fotoUrl: 'https://www.camara.leg.br/internet/deputado/bandep/204379.jpg',
      email: 'dep.acaciofavacho@camara.leg.br',
      situacao: null,
      urlOficial: 'https://www.camara.leg.br/deputados/204379',
    });
  });

  it('normaliza o detalhe do parlamentar, usando o e-mail do gabinete quando necessário', () => {
    const p = normalizarParlamentarDetalhe(fixture<{ dados: never }>('deputado-detalhe').dados);
    expect(p).toMatchObject({
      id: '204379',
      casa: 'camara',
      nome: 'Acácio Favacho',
      partido: 'MDB',
      uf: 'AP',
      situacao: 'Exercício',
      email: 'dep.acaciofavacho@camara.leg.br',
    });
    expect(p.detalhes?.nomeCivil).toBe('ACÁCIO DA SILVA FAVACHO NETO');
    expect(p.detalhes?.gabinete).toEqual({
      sala: '414',
      predio: '4',
      telefone: '3215-5414',
      email: 'dep.acaciofavacho@camara.leg.br',
    });
    expect(p.detalhes?.redesSociais).toHaveLength(3);
  });

  it('normaliza evento sem expor o campo bruto e mantém texto limpo', () => {
    const d = fixture<{ dados: never[] }>('eventos').dados[0]!;
    const e = normalizarEvento(d);
    expect(e).toMatchObject({
      id: '77273',
      casa: 'camara',
      inicio: '2025-09-02T09:08',
      tipo: 'Sessão Não Deliberativa Solene',
      local: 'Plenário da Câmara dos Deputados',
      situacao: 'Encerrada',
      pauta: [],
    });
    expect(e.descricao).not.toMatch(/[\r\n]/);
  });

  it('normaliza itens de pauta, com e sem relator', () => {
    const itens = fixture<{ dados: never[] }>('evento-pauta').dados.map(normalizarItemPauta);
    expect(itens[0]).toMatchObject({
      ordem: 1,
      regime: 'Matéria Sobre a Mesa',
      relator: null,
      proposicao: {
        id: '2558261',
        tipo: 'REQ',
        numero: 3753,
        ano: 2025,
        identificacao: 'REQ 3753/2025',
      },
    });
    expect(itens[1]?.relator).toBe('Luis Tibé');
  });

  it('resultado da votação: 1 aprovada, 0 rejeitada, nulo indefinido', () => {
    expect(resultadoDaAprovacao(1)).toBe('aprovada');
    expect(resultadoDaAprovacao(0)).toBe('rejeitada');
    expect(resultadoDaAprovacao(null)).toBe('indefinido');
    expect(resultadoDaAprovacao(undefined)).toBe('indefinido');
  });

  it('votação sem votos é simbólica (nominal false)', () => {
    const d = fixture<{ dados: never[] }>('evento-votacoes').dados[0]!;
    const v = normalizarVotacao(d, fixture<{ dados: never[] }>('votacao-votos-vazia').dados);
    expect(v).toMatchObject({
      id: '2554698-23',
      casa: 'camara',
      resultado: 'aprovada',
      nominal: false,
      placar: { sim: 0, nao: 0, abstencao: 0, outros: 0 },
    });
  });

  it('votação com votos é nominal e soma o placar', () => {
    const detalhe = fixture<{ dados: never }>('votacao-detalhe').dados;
    const votos = fixture<{ dados: never[] }>('votacao-votos').dados.map(normalizarVoto);
    const v = normalizarVotacao(detalhe, votos);
    expect(v.nominal).toBe(true);
    expect(v.placar).toEqual({ sim: 3, nao: 1, abstencao: 0, outros: 1 });
    expect(v.proposicao?.identificacao).toBe('PLP 92/2024');
  });

  it('voto traz explicação em linguagem simples', () => {
    const votos = fixture<{ dados: never[] }>('votacao-votos').dados.map(normalizarVoto);
    expect(votos[0]).toMatchObject({
      voto: 'Sim',
      votoExplicado: 'Votou a favor.',
      parlamentar: { casa: 'camara', id: '220631', partido: 'REPUBLICANOS', uf: 'MG' },
    });
    expect(votos.find((v) => v.voto === 'Artigo 17')?.votoExplicado).toMatch(/artigo 17/);
  });

  it('calcularPlacar agrupa Obstrução e Artigo 17 em outros', () => {
    const mk = (voto: string) => ({
      parlamentar: {
        id: '1',
        casa: 'camara' as const,
        nome: 'x',
        partido: null,
        uf: null,
        fotoUrl: null,
      },
      voto,
      votoExplicado: null,
    });
    expect(calcularPlacar(['Sim', 'Não', 'Abstenção', 'Obstrução', 'Artigo 17'].map(mk))).toEqual({
      sim: 1,
      nao: 1,
      abstencao: 1,
      outros: 2,
    });
  });

  it('votação de listagem extrai a proposição do objeto', () => {
    const v = normalizarVotacao({
      id: '1-1',
      aprovacao: 0,
      proposicaoObjeto: 'PL 703/2022',
      uriProposicaoObjeto: 'https://dadosabertos.camara.leg.br/api/v2/proposicoes/2318667',
    });
    expect(v.resultado).toBe('rejeitada');
    expect(v.proposicao).toMatchObject({ id: '2318667', tipo: 'PL', numero: 703, ano: 2022 });
  });

  it('monta a identificação da proposição', () => {
    expect(identificacaoProposicao('PL', 1234, 2026)).toBe('PL 1234/2026');
    expect(identificacaoProposicao('PEP', 1, 0)).toBe('PEP 1');
  });

  it('normaliza a proposição completa com resumo feito de dados oficiais', () => {
    const p = normalizarProposicao(fixture<{ dados: never }>('proposicao-detalhe').dados, {
      autores: fixture<{ dados: never[] }>('proposicao-autores').dados,
      tramitacoes: fixture<{ dados: never[] }>('proposicao-tramitacoes').dados,
      temas: fixture<{ dados: never[] }>('proposicao-temas').dados,
    });
    expect(p).toMatchObject({
      id: '2456284',
      casa: 'camara',
      tipo: 'PL',
      numero: 226,
      ano: 2024,
      identificacao: 'PL 226/2024',
      ementaDetalhada: null,
      dataApresentacao: '2024-08-30T18:02',
      situacaoAtual: 'Transformado em Norma Jurídica',
      orgaoAtual: 'MESA',
      urlTextoIntegral:
        'https://www.camara.leg.br/proposicoesWeb/prop_mostrarintegra?codteor=2472055',
      temas: ['Defesa e Segurança', 'Direito Penal e Processual Penal'],
    });
    expect(p.autores).toEqual([
      {
        nome: 'Senado Federal - Flávio Dino',
        tipo: 'Órgão do Poder Legislativo',
        ordemAssinatura: 1,
        proponente: true,
      },
    ]);
    expect(p.tramitacao).toHaveLength(3);
    expect(p.resumo).toContain('Situação atual: Transformado em Norma Jurídica (MESA).');
    expect(p.resumo).toContain('Temas: Defesa e Segurança');
    expect(p.keywords).toContain('Prisão preventiva');
  });

  it('separa palavras-chave', () => {
    expect(separarKeywords('A, B (1941), C. _ D, E.')).toEqual(['A', 'B (1941)', 'C', 'D', 'E']);
    expect(separarKeywords(null)).toEqual([]);
  });
});
