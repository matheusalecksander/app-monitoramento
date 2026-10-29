import type { Aviso } from '@/api';
import { IconeInfo, IconeRecarregar } from './Icones';

interface Props {
  avisos: Aviso[];
  /** Normalmente `refetch` da consulta. */
  aoTentarDeNovo?: () => void;
}

/**
 * Falha parcial: o BFF devolveu dados de uma Casa e `avisos` da outra.
 * Discreto, com faixa lateral cinza; aparece no topo da lista. Não renderiza nada sem avisos.
 */
export function AvisoParcial({ avisos, aoTentarDeNovo }: Props) {
  if (avisos.length === 0) return null;
  return (
    <div
      role="status"
      className="flex gap-3 rounded-sm border-l-4 border-border-forte bg-neutro-bg p-3 text-apoio text-text"
    >
      <IconeInfo tamanho={20} className="mt-0.5 text-neutro-fg" />
      <div className="flex-1">
        {avisos.map((a) => (
          <p key={`${a.casa}-${a.mensagem}`}>{a.mensagem}</p>
        ))}
        {aoTentarDeNovo && (
          <button
            type="button"
            onClick={aoTentarDeNovo}
            className="mt-1 inline-flex min-h-8 items-center gap-1 font-semibold text-primary underline"
          >
            <IconeRecarregar tamanho={14} />
            Tentar de novo
          </button>
        )}
      </div>
    </div>
  );
}
