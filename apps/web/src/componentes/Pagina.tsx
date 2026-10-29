import { useEffect, type ReactNode } from 'react';
import { BotaoCompartilhar } from './BotaoCompartilhar';

interface PaginaProps {
  titulo: string;
  /** Frase de apoio sob o título. */
  descricao?: ReactNode;
  /** Mostra o botão Compartilhar (padrão: sim; toda página tem URL própria). */
  compartilhar?: boolean;
  children?: ReactNode;
}

/** Estrutura padrão de página: título (h1), botão compartilhar e `document.title`. */
export function Pagina({ titulo, descricao, compartilhar = true, children }: PaginaProps) {
  useEffect(() => {
    document.title = `${titulo} · Monitor do Congresso`;
  }, [titulo]);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-titulo-pagina md:text-4xl">{titulo}</h1>
          {compartilhar && <BotaoCompartilhar titulo={titulo} />}
        </div>
        {descricao && <p className="text-corpo text-text-muted">{descricao}</p>}
      </header>
      {children}
    </div>
  );
}

interface SecaoProps {
  /** `id` do título, usado em `aria-labelledby`. */
  id: string;
  titulo: string;
  /** Link ou botão à direita do título ("Ver todas"). */
  acao?: ReactNode;
  children: ReactNode;
}

/** Bloco com título de seção (h2). */
export function Secao({ id, titulo, acao, children }: SecaoProps) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-titulo-secao">
          {titulo}
        </h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

/** Corpo das páginas ainda não implementadas. Cada agente substitui o arquivo da página inteiro. */
export function EmConstrucao({ detalhe }: { detalhe?: string }) {
  return (
    <p className="rounded-md border border-dashed border-border-forte bg-surface p-6 text-text-muted">
      Esta página ainda está em construção.{detalhe ? ` ${detalhe}` : ''}
    </p>
  );
}
