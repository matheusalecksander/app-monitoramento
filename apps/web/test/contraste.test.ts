import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs sem tipos
import { conferir, lerTokens, PARES, PARES_FAIXA } from '../scripts/contraste.mjs';

interface Par {
  fg: string;
  bg: string;
  minimo: number;
  razao: number;
  ok: boolean;
}

describe('contraste dos tokens (WCAG AA)', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/tema.css'), 'utf8');
  const claro: Par[] = conferir(lerTokens(css));
  const escuro: Par[] = conferir(lerTokens(css, 'escuro'), [...PARES, ...PARES_FAIXA]);
  const casos = [
    ...claro.map((p) => [`claro: ${p.fg} sobre ${p.bg}`, p] as const),
    ...escuro.map((p) => [`escuro: ${p.fg} sobre ${p.bg}`, p] as const),
  ];

  it.each(casos)('%s', (_nome, p) => {
    expect(p.razao).toBeGreaterThanOrEqual(p.minimo);
  });
});
