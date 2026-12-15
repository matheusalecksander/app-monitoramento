import { useEffect, type ReactNode } from 'react';
import { BotaoCompartilhar } from './BotaoCompartilhar';

interface PaginaProps {
  titulo: string;
  /** Frase de apoio sob o título. */
  descricao?: ReactNode;
  /** Mostra o botão Compartilhar (padrão: sim; toda página tem URL própria). */
  compartilhar?: boolean;
  /** Conteúdo da faixa, abaixo da descrição (filtros, dados do parlamentar). */
  naFaixa?: ReactNode;
  /** Destaque em largura total, abaixo do título (ex.: plenário). */
  destaque?: ReactNode;
  children?: ReactNode;
}

/** Acima deste tamanho o título é uma frase da fonte oficial, não um nome: letra menor. */
const TITULO_LONGO = 60;

/** Estrutura padrão de página: título (h1), botão compartilhar e `document.title`. */
export function Pagina({
  titulo,
  descricao,
  compartilhar = true,
  naFaixa,
  destaque,
  children,
}: PaginaProps) {
  useEffect(() => {
    document.title = `${titulo} · Monitor do Congresso`;
  }, [titulo]);
  return (
    <>
      <header className="noite mx-[calc(50%-50vw)] bg-faixa">
        <div className="mx-auto max-w-6xl space-y-6 px-4 pb-10 pt-6 md:pt-8">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div className="min-w-0 flex-1 basis-80 space-y-3">
              <h1
                className={
                  titulo.length > TITULO_LONGO
                    ? 'text-titulo-secao md:text-2xl'
                    : 'text-titulo-pagina md:text-4xl'
                }
              >
                {titulo}
              </h1>
              {descricao && (
                <div className="max-w-prose text-corpo text-text-muted">{descricao}</div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {naFaixa}
              {compartilhar && <BotaoCompartilhar titulo={titulo} />}
            </div>
          </div>
          {destaque}
        </div>
      </header>
      <div className="space-y-12 pt-8 md:pt-12">{children}</div>
    </>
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
    <section aria-labelledby={id} className="space-y-4">
      <div className="flex items-baseline justify-between gap-3 border-t-2 border-text pt-4">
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
