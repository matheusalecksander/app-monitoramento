import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

export function renderizar(ui: ReactElement, rota = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[rota]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

export type Resposta = unknown | { __status: number; corpo: unknown } | Error;
export const status = (codigo: number, corpo: unknown) => ({ __status: codigo, corpo });

/** Troca o `fetch` global: o mapa vai de caminho (sem query) para o corpo JSON, `status(...)` ou um Error. */
export function mockarApi(rotas: Record<string, Resposta | (() => Resposta)>) {
  const chamadas: string[] = [];
  const fetchFalso = vi.fn(async (entrada: RequestInfo | URL) => {
    const url = new URL(String(entrada), 'http://localhost');
    chamadas.push(url.pathname + url.search);
    const bruto = rotas[url.pathname];
    if (bruto === undefined) throw new Error(`Rota não mockada: ${url.pathname}`);
    const r = typeof bruto === 'function' ? (bruto as () => Resposta)() : bruto;
    if (r instanceof Error) throw r;
    const comStatus = r as { __status?: number; corpo?: unknown };
    if (comStatus && typeof comStatus === 'object' && '__status' in comStatus) {
      return new Response(JSON.stringify(comStatus.corpo), { status: comStatus.__status });
    }
    return new Response(JSON.stringify(r), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchFalso);
  return { fetchFalso, chamadas };
}
