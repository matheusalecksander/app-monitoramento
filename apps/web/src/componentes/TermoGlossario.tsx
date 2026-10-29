import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { buscarTermo } from '@/glossario/termos';
import { IconeAjuda } from './Icones';

interface Props {
  /** `slug` do termo em `src/glossario/termos.ts` (ex.: "ementa", "pl"). */
  termo: string;
  /** Texto exibido; por padrão, o nome do termo no glossário. */
  children?: ReactNode;
}

/**
 * Termo técnico com explicação acessível.
 * - Abre por foco (teclado), toque/clique (alterna) e passar o mouse; fecha com Esc ou ao sair.
 * - A explicação está sempre ligada ao botão por `aria-describedby`, então leitor de tela a lê mesmo fechado.
 * - O tooltip traz o link "Ver no glossário" para `/glossario#termo`.
 */
export function TermoGlossario({ termo, children }: Props) {
  const item = buscarTermo(termo);
  const [aberto, setAberto] = useState(false);
  const idTooltip = useId();
  const raiz = useRef<HTMLSpanElement>(null);
  const ponteiro = useRef<string | null>(null);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aberto]);

  if (!item) return <>{children ?? termo}</>;

  return (
    <span
      ref={raiz}
      className="relative inline-block"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setAberto(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setAberto(false)}
      onBlur={(e) => {
        if (!raiz.current?.contains(e.relatedTarget as Node | null)) setAberto(false);
      }}
    >
      <button
        type="button"
        aria-describedby={idTooltip}
        aria-expanded={aberto}
        className="inline-flex cursor-help items-center gap-0.5 rounded-sm font-medium text-primary underline decoration-dotted underline-offset-4"
        onPointerDown={(e) => {
          ponteiro.current = e.pointerType;
        }}
        onFocus={() => {
          // foco por teclado abre; foco vindo de ponteiro é tratado pelo clique
          if (!ponteiro.current) setAberto(true);
        }}
        onClick={() => {
          // mouse: o hover já abriu, o clique não fecha; toque e teclado alternam
          const tipo = ponteiro.current;
          ponteiro.current = null;
          setAberto((v) => (tipo === 'mouse' ? true : !v));
        }}
      >
        {children ?? item.termo}
        <IconeAjuda tamanho={14} />
      </button>
      <span
        hidden={!aberto}
        className="absolute left-0 top-full z-20 mt-1 block w-72 max-w-[calc(100vw-2rem)] rounded-md border border-border-forte bg-surface p-3 text-left text-apoio font-normal text-text shadow-lg"
      >
        <span className="block font-semibold">
          {item.termo}
          {item.porExtenso ? ` — ${item.porExtenso}` : ''}
        </span>
        <span id={idTooltip} role="tooltip" className="mt-1 block">
          {item.curta}
        </span>
        <Link
          to={`/glossario#${item.slug}`}
          className="mt-2 inline-block font-medium text-primary underline"
        >
          Ver no glossário
        </Link>
      </span>
    </span>
  );
}
