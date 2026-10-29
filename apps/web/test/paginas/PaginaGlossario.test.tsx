import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TERMOS } from '@/glossario/termos';
import { PaginaGlossario } from '@/paginas/PaginaGlossario';
import { renderizar } from '../util';

describe('Glossário', () => {
  it('traz os termos do PRD, cada um com âncora', () => {
    const { container } = renderizar(<PaginaGlossario />, '/glossario#ementa');
    for (const slug of [
      'ementa',
      'tramitacao',
      'regime-de-urgencia',
      'votacao-simbolica',
      'votacao-secreta',
      'obstrucao',
      'pl',
      'pec',
      'plp',
      'mpv',
      'sessao-deliberativa',
      'artigo-17',
    ]) {
      expect(container.querySelector(`#${slug}`), slug).not.toBeNull();
      expect(
        screen
          .getAllByRole('link', { name: new RegExp('') })
          .some((a) => a.getAttribute('href') === `#${slug}`),
      ).toBe(true);
    }
    expect(container.querySelectorAll('dt')).toHaveLength(TERMOS.length);
  });

  it('slugs são únicos', () => {
    expect(new Set(TERMOS.map((t) => t.slug)).size).toBe(TERMOS.length);
  });
});
