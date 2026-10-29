import { describe, expect, it } from 'vitest';
import { dataValida, hoje, resolverPeriodo, somarDias } from '../../src/servicos/periodo.js';

describe('períodos', () => {
  it('valida datas reais no formato AAAA-MM-DD', () => {
    expect(dataValida('2026-02-28')).toBe(true);
    expect(dataValida('2026-02-30')).toBe(false);
    expect(dataValida('2026-2-3')).toBe(false);
    expect(dataValida('2026-10-29T10:00')).toBe(false);
  });

  it('usa o dia de Brasília para "hoje"', () => {
    expect(hoje(new Date('2026-10-30T01:30:00Z'))).toBe('2026-10-29');
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('completa o período passado e o futuro', () => {
    const base = { hoje: '2026-10-29' };
    expect(resolverPeriodo({}, { ...base, padraoDias: 30, direcao: 'passado' })).toEqual({
      inicio: '2026-09-29',
      fim: '2026-10-29',
    });
    expect(
      resolverPeriodo({ inicio: '2026-10-01' }, { ...base, padraoDias: 30, direcao: 'passado' }),
    ).toEqual({
      inicio: '2026-10-01',
      fim: '2026-10-29',
    });
    expect(resolverPeriodo({}, { ...base, padraoDias: 7, direcao: 'futuro' })).toEqual({
      inicio: '2026-10-29',
      fim: '2026-11-05',
    });
    expect(
      resolverPeriodo({ fim: '2026-11-10' }, { ...base, padraoDias: 7, direcao: 'futuro' }),
    ).toEqual({
      inicio: '2026-10-29',
      fim: '2026-11-10',
    });
  });

  it('rejeita período invertido ou maior que o máximo', () => {
    const o = { hoje: '2026-10-29', padraoDias: 7, direcao: 'passado' as const };
    expect(() => resolverPeriodo({ inicio: '2026-10-10', fim: '2026-10-01' }, o)).toThrow(/depois/);
    expect(() => resolverPeriodo({ inicio: '2025-10-01', fim: '2026-10-29' }, o)).toThrow(/365/);
    expect(resolverPeriodo({ inicio: '2025-10-29', fim: '2026-10-29' }, o).inicio).toBe(
      '2025-10-29',
    );
  });
});
