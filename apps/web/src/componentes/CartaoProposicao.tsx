import type { ProposicaoResumo } from '@/api';
import { tipoPorExtenso } from '@/glossario/termos';
import { LinhaLink } from './Card';
import { ChipCasa } from './ChipCasa';

/** Linha de projeto para listas (use dentro de uma lista). O tipo vem por extenso (o termo com tooltip fica nas páginas de detalhe). */
export function CartaoProposicao({ proposicao }: { proposicao: ProposicaoResumo }) {
  return (
    <LinhaLink
      to={`/proposicoes/${proposicao.casa}/${encodeURIComponent(proposicao.id)}`}
      className="h-full"
    >
      <h3 className="numero text-xl">{proposicao.identificacao}</h3>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <ChipCasa casa={proposicao.casa} />
        <span className="text-apoio text-text-muted">{tipoPorExtenso(proposicao.tipo)}</span>
      </div>
      <p className="mt-3 line-clamp-3 max-w-prose text-apoio text-text">
        {proposicao.ementa ?? 'Sem resumo oficial disponível.'}
      </p>
    </LinhaLink>
  );
}
