import { readFileSync } from 'node:fs';
import { vi } from 'vitest';
import { ClienteCamara } from '../../src/clients/camara/index.js';

export function fixture<T = unknown>(nome: string): T {
  return JSON.parse(
    readFileSync(new URL(`../fixtures/camara/${nome}.json`, import.meta.url), 'utf8'),
  ) as T;
}

export const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status });

/** Cliente da Câmara com fetch simulado. `rotas` mapeia caminho (sem a base) para o corpo. */
export function clienteComRotas(rotas: Record<string, unknown>) {
  const chamadas: string[] = [];
  const fetchImpl = vi.fn(async (url: string) => {
    chamadas.push(url);
    const u = new URL(url);
    const chave = u.pathname.replace('/api/v2', '') + u.search;
    const corpo = rotas[chave] ?? rotas[u.pathname.replace('/api/v2', '')];
    if (corpo === undefined) return resposta({ erro: 'sem rota' }, 404);
    return resposta(corpo);
  });
  const cliente = new ClienteCamara({
    httpOpcoes: { fetchImpl: fetchImpl as unknown as typeof fetch, dormir: async () => {} },
  });
  return { cliente, chamadas, fetchImpl };
}
