import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { comCasa, useFiltroCasa } from '@/casa/useFiltroCasa';

const envolver = (rota: string) =>
  function Envoltorio({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[rota]}>{children}</MemoryRouter>;
  };

beforeEach(() => window.localStorage.clear());

describe('filtro de casa', () => {
  it('lê ?casa= da URL e ignora valores inválidos', () => {
    const a = renderHook(() => useFiltroCasa(), { wrapper: envolver('/votacoes?casa=camara') });
    expect(a.result.current.casa).toBe('camara');
    expect(a.result.current.casaApi).toBe('camara');
    const b = renderHook(() => useFiltroCasa(), { wrapper: envolver('/?casa=lua') });
    expect(b.result.current.casa).toBe('ambos');
    expect(b.result.current.casaApi).toBeUndefined();
  });

  it('definir atualiza a URL, persiste e mantém outros parâmetros', () => {
    const { result } = renderHook(() => useFiltroCasa(), { wrapper: envolver('/?busca=ana') });
    act(() => result.current.definir('senado'));
    expect(result.current.casa).toBe('senado');
    expect(window.localStorage.getItem('monitor.casa')).toBe('senado');
    act(() => result.current.definir('ambos'));
    expect(result.current.casa).toBe('ambos');
  });

  it('funciona com o localStorage bloqueado', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const { result } = renderHook(() => useFiltroCasa(), { wrapper: envolver('/') });
    expect(() => act(() => result.current.definir('camara'))).not.toThrow();
    expect(result.current.casa).toBe('camara');
    vi.restoreAllMocks();
  });

  it('comCasa acrescenta o filtro aos links, respeitando busca e hash', () => {
    expect(comCasa('/votacoes', 'camara')).toBe('/votacoes?casa=camara');
    expect(comCasa('/?busca=ana', 'senado')).toBe('/?busca=ana&casa=senado');
    expect(comCasa('/votacoes', 'ambos')).toBe('/votacoes');
  });
});
