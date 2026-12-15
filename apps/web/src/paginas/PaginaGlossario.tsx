import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Card } from '@/componentes/Card';
import { Pagina } from '@/componentes/Pagina';
import { TERMOS } from '@/glossario/termos';

/** Glossário: um verbete por termo de `src/glossario/termos.ts`, cada um com âncora (`#ementa`). */
export function PaginaGlossario() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const alvo = document.getElementById(decodeURIComponent(hash.slice(1)));
    alvo?.scrollIntoView?.({ block: 'start' });
  }, [hash]);

  return (
    <Pagina
      titulo="Glossário"
      descricao="O que significam os termos mais usados no Congresso, em linguagem simples."
    >
      <nav aria-label="Termos do glossário">
        <ul className="flex flex-wrap gap-2">
          {TERMOS.map((t) => (
            <li key={t.slug}>
              <a
                href={`#${t.slug}`}
                className="inline-flex min-h-8 items-center rounded-pill border border-border-forte bg-surface px-3 text-apoio font-medium text-primary hover:bg-primary-soft"
              >
                {t.termo}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <dl className="grid gap-4 md:grid-cols-2">
        {TERMOS.map((t) => (
          <Card
            key={t.slug}
            como="div"
            id={t.slug}
            className="scroll-mt-4 target:bg-primary-soft target:outline-2 target:outline-primary"
          >
            <dt className="text-titulo-secao">
              {t.termo}
              {t.porExtenso && (
                <span className="font-normal text-text-muted"> — {t.porExtenso}</span>
              )}
            </dt>
            <dd className="mt-1 text-corpo">{t.completa}</dd>
          </Card>
        ))}
      </dl>
    </Pagina>
  );
}
