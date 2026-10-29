import { describe, expect, it } from 'vitest';
import { SIGLAS_VOTO_SENADO, explicarVoto, tipoDaSigla } from '../../src/clients/senado/votos.js';
import { fixture } from './helpers.js';

describe('dicionário de siglas de voto', () => {
  it('explica as siglas principais em português simples', () => {
    expect(explicarVoto('Sim')).toBe('Votou a favor.');
    expect(explicarVoto('Não')).toBe('Votou contra.');
    expect(explicarVoto('Abstenção')).toMatch(/presença/);
    expect(explicarVoto('P-NRV')).toMatch(/não registrou voto/i);
    expect(explicarVoto('AP')).toMatch(/atividade parlamentar/i);
    expect(explicarVoto('LS')).toMatch(/saúde/i);
    expect(explicarVoto('NCom')).toMatch(/não compareceu/i);
    expect(explicarVoto('Votou')).toMatch(/secreta/i);
  });
  it('reconhece "Presidente (art. 51 RISF)"', () => {
    expect(explicarVoto('Presidente (art. 51 RISF)')).toMatch(/presidia/i);
    expect(tipoDaSigla('Presidente (art. 51 RISF)')).toBe('presente');
  });
  it('usa a descrição oficial para sigla desconhecida e um texto padrão sem descrição', () => {
    expect(explicarVoto('XYZ', 'Situação nova')).toBe('Situação nova.');
    expect(explicarVoto('XYZ')).toMatch(/sem explicação/i);
    expect(explicarVoto('')).toBeNull();
    expect(explicarVoto(null)).toBeNull();
  });
  it('classifica os tipos usados na presença', () => {
    expect(tipoDaSigla('Sim')).toBe('voto');
    expect(tipoDaSigla('P-NRV')).toBe('presente');
    expect(tipoDaSigla('NCom')).toBe('ausente');
    expect(tipoDaSigla('AP')).toBe('ausente');
    expect(tipoDaSigla('LS')).toBe('afastado');
    expect(tipoDaSigla('NA')).toBe('neutro');
    expect(tipoDaSigla('desconhecida')).toBe('neutro');
  });
  it('cobre todas as siglas oficiais de tipos de comparecimento (fixture real)', () => {
    const r = fixture<{
      ListaTiposComparecimento: {
        TiposComparecimento: { TipoComparecimento: { Sigla: string }[] };
      };
    }>('tipos-comparecimento');
    const siglas = r.ListaTiposComparecimento.TiposComparecimento.TipoComparecimento.map(
      (t) => t.Sigla,
    );
    const faltando = siglas.filter((s) => !(s in SIGLAS_VOTO_SENADO));
    // Siglas fora do dicionário caem em "neutro" com explicação padrão; a lista deve ser pequena.
    expect(faltando).toEqual([]);
  });
});
