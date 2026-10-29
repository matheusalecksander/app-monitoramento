import { describe, expect, it } from 'vitest';
import {
  calcularPresenca,
  dentroDeAfastamento,
  METODOLOGIA_PRESENCA_SENADO,
} from '../../src/clients/senado/presenca.js';
import type { VotacaoSenadoDto } from '../../src/clients/senado/tipos.js';
import { fixture } from './helpers.js';

const votacoes = (): VotacaoSenadoDto[] => fixture('votacoes');
const periodo = { inicio: '2026-06-01', fim: '2026-10-31' };

/** Sessões da fixture: 564648 (10/06, secreta), 591267 (14/10, duas votações), 591273 (15/10). */
describe('calcularPresenca', () => {
  it('conta sessões (não votações) em que o senador votou ou estava presente', () => {
    const r = calcularPresenca({ codigoSenador: '5672', ...periodo, votacoes: votacoes() });
    expect(r.sessoesNoPeriodo).toBe(3);
    expect(r.presencas).toBe(3);
    expect(r.percentual).toBe(100);
    expect(r.eventos.map((e) => e.id)).toEqual(['564648', '591267', '591273']);
    expect(r.eventos[0]).toMatchObject({
      casa: 'senado',
      inicio: '2026-06-10',
      pauta: [],
      local: 'Plenário do Senado Federal',
    });
    expect(r.metodologia).toBe(METODOLOGIA_PRESENCA_SENADO);
  });

  it('voto secreto ("Votou") conta como presença', () => {
    const so = votacoes().filter((v) => v.votacaoSecreta === 'S');
    const r = calcularPresenca({ codigoSenador: '1', ...periodo, votacoes: so });
    expect(r.sessoesNoPeriodo).toBe(0);
    const r2 = calcularPresenca({ codigoSenador: '5973', ...periodo, votacoes: so });
    expect(r2.presencas).toBe(1);
  });

  it('"Não compareceu" vira ausência e reduz o percentual', () => {
    const r = calcularPresenca({ codigoSenador: '5973', ...periodo, votacoes: votacoes() });
    expect(r.sessoesNoPeriodo).toBe(3);
    expect(r.presencas).toBe(2); // 10/06 (secreta) e 14/10; faltou em 15/10 (NCom)
    expect(r.ausencias).toBe(1);
    expect(r.percentual).toBe(66.7);
  });

  it('P-NRV conta como presente (estava na sessão, só não registrou voto)', () => {
    const r = calcularPresenca({ codigoSenador: '739', ...periodo, votacoes: votacoes() });
    expect(r.presencas).toBe(3);
  });

  it('licença (LS) não entra na conta: afastamento é descontado', () => {
    // 4694: LS em 14/10 (as duas votações) e AP em 15/10; voto secreto em 10/06
    const r = calcularPresenca({ codigoSenador: '4694', ...periodo, votacoes: votacoes() });
    expect(r.sessoesComAfastamento).toBe(1);
    expect(r.ausenciasJustificadas).toBe(1); // AP em 15/10
    expect(r.presencas).toBe(1);
    expect(r.sessoesNoPeriodo).toBe(2);
    expect(r.percentual).toBe(50);
  });

  it('ausência (AP) dentro de um período de licença cadastrado também é descontada', () => {
    const afastamentos = [
      { id: '1', inicio: '2026-10-15', fim: '2026-10-20', sigla: 'L2', descricao: 'Licença saúde' },
    ];
    const r = calcularPresenca({
      codigoSenador: '4694',
      ...periodo,
      votacoes: votacoes(),
      afastamentos,
    });
    expect(r.ausenciasJustificadas).toBe(0);
    expect(r.sessoesComAfastamento).toBe(2);
    expect(r.sessoesNoPeriodo).toBe(1);
    expect(r.percentual).toBe(100);
  });

  it('afastamento sem data de fim vale até o fim do período; quem votou continua presente', () => {
    expect(
      dentroDeAfastamento('2026-12-01', [
        { id: null, inicio: '2026-01-01', fim: null, sigla: null, descricao: null },
      ]),
    ).toBe(true);
    expect(
      dentroDeAfastamento('2025-12-31', [
        { id: null, inicio: '2026-01-01', fim: null, sigla: null, descricao: null },
      ]),
    ).toBe(false);
    const afastamentos = [
      { id: '1', inicio: '2026-01-01', fim: null, sigla: null, descricao: null },
    ];
    const r = calcularPresenca({
      codigoSenador: '5672',
      ...periodo,
      votacoes: votacoes(),
      afastamentos,
    });
    expect(r.presencas).toBe(3);
  });

  it('respeita o período pedido (datas inclusivas)', () => {
    const r = calcularPresenca({
      codigoSenador: '5672',
      inicio: '2026-10-15',
      fim: '2026-10-15',
      votacoes: votacoes(),
    });
    expect(r.sessoesNoPeriodo).toBe(1);
    expect(r.eventos[0]?.id).toBe('591273');
  });

  it('período sem votações: zero sessões, percentual null e metodologia presente', () => {
    const r = calcularPresenca({
      codigoSenador: '5672',
      inicio: '2026-07-01',
      fim: '2026-07-31',
      votacoes: votacoes(),
    });
    expect(r).toMatchObject({ sessoesNoPeriodo: 0, presencas: 0, percentual: null, eventos: [] });
    expect(r.metodologia).toMatch(/votações/);
    expect(
      calcularPresenca({ codigoSenador: '5672', ...periodo, votacoes: [] }).percentual,
    ).toBeNull();
  });

  it('senador sem registro nas votações (ex.: suplente no lugar) não é penalizado', () => {
    const r = calcularPresenca({ codigoSenador: '1', ...periodo, votacoes: votacoes() });
    expect(r.sessoesNoPeriodo).toBe(0);
  });

  it('a metodologia explica em português simples que é um indicador baseado em votações', () => {
    expect(METODOLOGIA_PRESENCA_SENADO).toMatch(/indicador/);
    expect(METODOLOGIA_PRESENCA_SENADO).toMatch(/votações/);
    expect(METODOLOGIA_PRESENCA_SENADO).toMatch(/licença|afastado/);
  });
});
