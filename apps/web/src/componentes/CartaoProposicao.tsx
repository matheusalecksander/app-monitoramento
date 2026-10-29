import type { ProposicaoResumo } from '@/api';
import { tipoPorExtenso } from '@/glossario/termos';
import { CardLink } from './Card';
import { ChipCasa } from './ChipCasa';

/** Cartão de projeto para listas. O tipo vem por extenso (o termo com tooltip fica nas páginas de detalhe). */
export function CartaoProposicao({ proposicao }: { proposicao: ProposicaoResumo }) {
  return (
    <CardLink to={`/proposicoes/${proposicao.casa}/${encodeURIComponent(proposicao.id)}`}>
      <div className="flex flex-wrap items-center gap-2">
        <ChipCasa casa={proposicao.casa} />
        <span className="text-apoio text-text-muted">{tipoPorExtenso(proposicao.tipo)}</span>
      </div>
      <h3 className="mt-2 text-titulo-card">{proposicao.identificacao}</h3>
      <p className="mt-1 line-clamp-3 text-apoio text-text-muted">
        {proposicao.ementa ?? 'Sem resumo oficial disponível.'}
      </p>
      <p className="mt-3 text-apoio font-semibold text-primary">Ver detalhes →</p>
    </CardLink>
  );
}
