import { Link } from 'react-router-dom';
import type { Evento, ItemPauta } from '@/api';
import { ChipCasa } from '@/componentes/ChipCasa';
import { TermoGlossario } from '@/componentes/TermoGlossario';
import { formatarHora } from '@/util/formatar';

/** Na Câmara o relator chega como objeto de deputado; no Senado (e em versões antigas) como texto. */
type RelatorBruto =
  string | { id?: string | number | null; nome?: string | null } | null | undefined;

function lerRelator(bruto: RelatorBruto): { nome: string; id: string | null } | null {
  if (!bruto) return null;
  if (typeof bruto === 'string') return bruto.trim() ? { nome: bruto, id: null } : null;
  const nome = bruto.nome?.trim();
  if (!nome) return null;
  return { nome, id: bruto.id != null && String(bruto.id) !== '' ? String(bruto.id) : null };
}

const ehUrgencia = (regime: string) => /urg[eê]ncia/i.test(regime);

function ItemDePauta({ item, casa }: { item: ItemPauta; casa: Evento['casa'] }) {
  const relator = lerRelator(item.relator as RelatorBruto);
  const p = item.proposicao;
  return (
    <li className="flex gap-3 text-apoio">
      <span
        className="w-6 shrink-0 pt-0.5 text-right font-semibold text-text-muted"
        aria-label="Ordem na pauta"
      >
        {item.ordem ?? '•'}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        {p ? (
          <>
            {p.id ? (
              <Link
                to={`/proposicoes/${p.casa}/${encodeURIComponent(p.id)}`}
                className="font-semibold text-primary underline"
              >
                {p.identificacao}
              </Link>
            ) : (
              <span className="font-semibold">{p.identificacao}</span>
            )}
            {p.ementa && <p className="text-text">{p.ementa}</p>}
          </>
        ) : (
          <p className="font-semibold">{item.topico ?? 'Item de pauta'}</p>
        )}
        {p && item.topico && <p className="text-text-muted">{item.topico}</p>}
        {relator && (
          <p className="text-text-muted">
            <TermoGlossario termo="relator">Relator</TermoGlossario>:{' '}
            {relator.id ? (
              <Link
                to={`/parlamentar/${p?.casa ?? casa}/${encodeURIComponent(relator.id)}`}
                className="font-medium text-primary underline"
              >
                {relator.nome}
              </Link>
            ) : (
              relator.nome
            )}
          </p>
        )}
        {(item.regime || item.situacao) && (
          <p className="text-text-muted">
            {item.regime && (
              <>
                Regime:{' '}
                {ehUrgencia(item.regime) ? (
                  <TermoGlossario termo="regime-de-urgencia">{item.regime}</TermoGlossario>
                ) : (
                  item.regime
                )}
              </>
            )}
            {item.regime && item.situacao && ' · '}
            {item.situacao && <>Situação: {item.situacao}</>}
          </p>
        )}
      </div>
    </li>
  );
}

function semPauta(casa: Evento['casa']): string {
  return casa === 'senado'
    ? 'Este evento não tem pauta. A agenda do Senado inclui sessões do Congresso Nacional e sessões não deliberativas, que não têm itens para votar.'
    : 'A pauta deste evento ainda não foi divulgada.';
}

/** Um evento da agenda: horário, tipo, local, Casa e a pauta item a item (ou uma explicação, sem pauta). */
export function EventoAgenda({ evento }: { evento: Evento }) {
  const hora = formatarHora(evento.inicio);
  const titulo = evento.tipo ?? evento.descricao ?? 'Evento';
  const detalhe = evento.descricao && evento.descricao !== titulo ? evento.descricao : null;
  return (
    <article className="gap-x-6 border-t border-border py-6 first:border-t-0 first:pt-0 max-sm:space-y-3 sm:grid sm:grid-cols-[7rem_minmax(0,1fr)]">
      <p className="numero text-2xl">{hora || 'Horário a definir'}</p>
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ChipCasa casa={evento.casa} />
          {evento.situacao && (
            <span className="text-legenda text-text-muted">{evento.situacao}</span>
          )}
        </div>
        <h3 className="text-titulo-card">{titulo}</h3>
        {detalhe && <p className="text-apoio text-text-muted">{detalhe}</p>}
        {evento.local && <p className="text-apoio text-text-muted">Local: {evento.local}</p>}
        {evento.pauta.length > 0 ? (
          <ol className="space-y-3 border-t border-border pt-3" aria-label="Pauta">
            {evento.pauta.map((item, i) => (
              <ItemDePauta
                key={`${item.ordem ?? 'x'}-${item.proposicao?.id ?? i}`}
                item={item}
                casa={evento.casa}
              />
            ))}
          </ol>
        ) : (
          <p className="border-t border-border pt-3 text-apoio text-text-muted">
            {semPauta(evento.casa)}
          </p>
        )}
      </div>
    </article>
  );
}
