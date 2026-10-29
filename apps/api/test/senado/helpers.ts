import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { vi } from 'vitest';
import type { ObterJson } from '../../src/clients/senado/tipos.js';

export function fixture<T = unknown>(nome: string): T {
  const url = new URL(`../fixtures/senado/${nome}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), 'utf-8')) as T;
}

/** Transporte falso: casa o caminho (com query) por igualdade exata ou prefixo. */
export function transporteFalso(rotas: Record<string, unknown | (() => unknown)>) {
  const chamadas: string[] = [];
  const fn = vi.fn(async (caminho: string) => {
    chamadas.push(caminho);
    const chave =
      Object.keys(rotas).find((k) => caminho === k) ??
      Object.keys(rotas)
        .filter((k) => caminho.startsWith(k))
        .sort((a, b) => b.length - a.length)[0];
    if (chave === undefined) throw new Error(`Rota sem mock: ${caminho}`);
    const v = rotas[chave];
    if (v instanceof Error) throw v;
    return typeof v === 'function' ? (v as () => unknown)() : v;
  });
  return { obterJson: fn as unknown as ObterJson, chamadas, fn };
}
