import { describe, expect, it } from 'vitest';
import {
  dataCompacta,
  emFrase,
  montarCaminho,
  normalizarData,
  somarDias,
  toArray,
} from '../../src/clients/senado/util.js';

describe('toArray', () => {
  it('devolve [] para null e undefined', () => {
    expect(toArray(null)).toEqual([]);
    expect(toArray(undefined)).toEqual([]);
  });
  it('embrulha objeto único (lista de 1 item que vem como objeto)', () => {
    expect(toArray({ a: 1 })).toEqual([{ a: 1 }]);
  });
  it('mantém arrays e devolve uma cópia', () => {
    const origem = [1, 2];
    const r = toArray(origem);
    expect(r).toEqual([1, 2]);
    expect(r).not.toBe(origem);
  });
  it('não descarta valores falsy válidos', () => {
    expect(toArray(0)).toEqual([0]);
    expect(toArray('')).toEqual(['']);
  });
});

describe('datas', () => {
  it('normaliza os formatos do Senado para AAAA-MM-DD', () => {
    expect(normalizarData('20261028')).toBe('2026-10-28');
    expect(normalizarData('2026-10-28')).toBe('2026-10-28');
    expect(normalizarData('2026-10-16 16:18:15')).toBe('2026-10-16');
    expect(normalizarData('2026-10-06T15:15:01.05')).toBe('2026-10-06');
    expect(normalizarData('28/10/2026')).toBe('2026-10-28');
  });
  it('devolve null para vazio ou inválido', () => {
    expect(normalizarData(null)).toBeNull();
    expect(normalizarData('')).toBeNull();
    expect(normalizarData('9 de outubro de 2026')).toBeNull();
  });
  it('compacta e soma dias', () => {
    expect(dataCompacta('2026-10-28')).toBe('20261028');
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('texto auxiliar', () => {
  it('emFrase converte só texto todo em maiúsculas', () => {
    expect(emFrase('AGUARDANDO DESPACHO')).toBe('Aguardando despacho');
    expect(emFrase('Plenário do Senado')).toBe('Plenário do Senado');
    expect(emFrase('  ')).toBeNull();
  });
  it('montarCaminho ignora valores vazios e codifica', () => {
    expect(montarCaminho('/x', { a: '1', b: undefined, c: '', d: 'a b' })).toBe('/x?a=1&d=a%20b');
    expect(montarCaminho('/x')).toBe('/x');
  });
});
