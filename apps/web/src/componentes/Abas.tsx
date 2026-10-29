import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface Aba {
  id: string;
  rotulo: string;
}

interface Props {
  abas: readonly Aba[];
  /** `id` da aba ativa (controlado: guarde-o em `?aba=` na URL). */
  ativa: string;
  aoMudar: (id: string) => void;
  /** Rótulo do conjunto de abas, lido por leitor de tela. */
  rotulo: string;
  /** Conteúdo do painel da aba ativa. */
  children: ReactNode;
}

/** Abas acessíveis (`tablist`): setas, Home e End movem o foco e ativam; só a ativa entra na ordem do Tab. */
export function Abas({ abas, ativa, aoMudar, rotulo, children }: Props) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const aoTeclar = (e: KeyboardEvent, indice: number) => {
    const ultimo = abas.length - 1;
    const destino =
      e.key === 'ArrowRight'
        ? indice === ultimo
          ? 0
          : indice + 1
        : e.key === 'ArrowLeft'
          ? indice === 0
            ? ultimo
            : indice - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? ultimo
              : -1;
    if (destino < 0) return;
    e.preventDefault();
    const alvo = abas[destino]!;
    aoMudar(alvo.id);
    refs.current[alvo.id]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label={rotulo} className="flex border-b border-border">
        {abas.map((aba, i) => {
          const selecionada = aba.id === ativa;
          return (
            <button
              key={aba.id}
              ref={(el) => {
                refs.current[aba.id] = el;
              }}
              role="tab"
              type="button"
              id={`aba-${aba.id}`}
              aria-selected={selecionada}
              aria-controls={`painel-${aba.id}`}
              tabIndex={selecionada ? 0 : -1}
              onClick={() => aoMudar(aba.id)}
              onKeyDown={(e) => aoTeclar(e, i)}
              className={`-mb-px flex-1 border-b-[3px] px-3 py-3 text-corpo font-semibold ${
                selecionada
                  ? 'border-primary text-primary'
                  : 'border-transparent text-text-muted hover:text-text'
              }`}
            >
              {aba.rotulo}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`painel-${ativa}`}
        aria-labelledby={`aba-${ativa}`}
        tabIndex={0}
        className="pt-4"
      >
        {children}
      </div>
    </div>
  );
}
