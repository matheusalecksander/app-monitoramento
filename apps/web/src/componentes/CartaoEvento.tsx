import { Link } from 'react-router-dom';
import type { Evento } from '@/api';
import { formatarData, formatarHora, plural } from '@/util/formatar';
import { ChipCasa } from './ChipCasa';

interface Props {
  evento: Evento;
  /** Quantos itens de pauta mostrar (padrão: todos). */
  maxItens?: number;
}

/** Evento da agenda com os itens de pauta, cada um com link para o projeto. */
export function CartaoEvento({ evento, maxItens }: Props) {
  const itens = maxItens ? evento.pauta.slice(0, maxItens) : evento.pauta;
  const restantes = evento.pauta.length - itens.length;
  const titulo = evento.descricao ?? evento.tipo ?? 'Evento';
  return (
    <article className="gap-x-6 py-6 max-sm:space-y-3 sm:grid sm:grid-cols-[9.5rem_minmax(0,1fr)]">
      <p>
        <span className="numero block text-2xl">{formatarHora(evento.inicio) || 'A definir'}</span>
        <span className="text-apoio text-text-muted">{formatarData(evento.inicio)}</span>
      </p>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <ChipCasa casa={evento.casa} />
          {evento.situacao && <span className="text-apoio text-text-muted">{evento.situacao}</span>}
        </div>
        <h3 className="mt-3 line-clamp-3 text-titulo-card">{titulo}</h3>
        {evento.local && <p className="mt-1 text-apoio text-text-muted">{evento.local}</p>}
        {itens.length > 0 ? (
          <ul className="mt-3 space-y-2 border-t border-border pt-3">
            {itens.map((item, i) => (
              <li key={`${item.ordem ?? i}-${item.proposicao?.id ?? i}`} className="text-apoio">
                {item.proposicao ? (
                  <>
                    <Link
                      to={`/proposicoes/${item.proposicao.casa}/${encodeURIComponent(item.proposicao.id)}`}
                      className="font-semibold text-primary underline"
                    >
                      {item.proposicao.identificacao}
                    </Link>
                    {item.proposicao.ementa && (
                      <span className="line-clamp-2 text-text-muted">{item.proposicao.ementa}</span>
                    )}
                  </>
                ) : (
                  <span>{item.topico ?? 'Item de pauta'}</span>
                )}
              </li>
            ))}
            {restantes > 0 && (
              <li className="text-apoio text-text-muted">
                e mais {plural(restantes, 'item', 'itens')} na pauta
              </li>
            )}
          </ul>
        ) : (
          <p className="mt-3 text-apoio text-text-muted">Sem itens de pauta divulgados.</p>
        )}
      </div>
    </article>
  );
}
