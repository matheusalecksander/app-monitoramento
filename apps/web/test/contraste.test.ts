import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs sem tipos
import { conferir, lerTokens } from '../scripts/contraste.mjs';

interface Par {
  fg: string;
  bg: string;
  minimo: number;
  razao: number;
  ok: boolean;
}

describe('contraste dos tokens (WCAG AA)', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/tema.css'), 'utf8');
  const pares: Par[] = conferir(lerTokens(css));

  it.each(pares.map((p) => [`${p.fg} sobre ${p.bg}`, p] as const))('%s', (_nome, p) => {
    expect(p.razao).toBeGreaterThanOrEqual(p.minimo);
  });
});
