import type { Votacao } from '@/api';
import { formatarData } from '@/util/formatar';
import { LinhaLink } from './Card';
import { ChipCasa } from './ChipCasa';
import { EtiquetaTipoVotacao } from './EtiquetaTipoVotacao';
import { Aviso } from './Aviso';
import { SeloResultado } from './SeloResultado';

/**
 * Linha de votação para listas (use dentro de uma lista). Sem placar: a lista da Câmara não o traz (e buscar o detalhe de cada
 * item seria caro). No Senado, que só tem votações nominais e secretas, mostra a etiqueta do tipo.
 */
export function CartaoVotacao({ votacao }: { votacao: Votacao }) {
  const titulo = votacao.descricao ?? votacao.proposicao?.identificacao ?? 'Votação sem descrição';
  return (
    <LinhaLink
      to={`/votacoes/${votacao.casa}/${encodeURIComponent(votacao.id)}`}
      className="gap-x-6 gap-y-2 max-sm:space-y-2 sm:grid sm:grid-cols-[9.5rem_minmax(0,1fr)]"
    >
      <div className="space-y-1">
        <SeloResultado resultado={votacao.resultado} destaque />
        <p className="text-apoio text-text-muted">{formatarData(votacao.data)}</p>
      </div>
      <div>
        <h3 className="line-clamp-3 max-w-prose text-titulo-card">{titulo}</h3>
        {votacao.proposicao && votacao.descricao && (
          <p className="mt-1 text-apoio text-text-muted">{votacao.proposicao.identificacao}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <ChipCasa casa={votacao.casa} />
          {votacao.casa === 'senado' && (
            <EtiquetaTipoVotacao tipo={votacao.nominal ? 'nominal' : 'secreta'} />
          )}
          <span className="text-apoio font-semibold text-primary">Ver placar e votos</span>
        </div>
      </div>
    </LinhaLink>
  );
}

/** Aviso fixo das listas que incluem votações da Câmara. */
export function AvisoListaVotacoesCamara() {
  return (
    <Aviso tipo="info">
      Na lista de votações da Câmara não mostramos o placar nem se a votação foi nominal ou
      simbólica. Abra a votação para ver o placar e como cada deputado votou.
    </Aviso>
  );
}
