import type { Votacao } from '@/api';
import { formatarData } from '@/util/formatar';
import { CardLink } from './Card';
import { ChipCasa } from './ChipCasa';
import { EtiquetaTipoVotacao } from './EtiquetaTipoVotacao';
import { Aviso } from './Aviso';
import { SeloResultado } from './SeloResultado';

/**
 * Cartão de votação para listas. Sem placar: a lista da Câmara não o traz (e buscar o detalhe de cada
 * item seria caro). No Senado, que só tem votações nominais e secretas, mostra a etiqueta do tipo.
 */
export function CartaoVotacao({ votacao }: { votacao: Votacao }) {
  const titulo = votacao.descricao ?? votacao.proposicao?.identificacao ?? 'Votação sem descrição';
  return (
    <CardLink to={`/votacoes/${votacao.casa}/${encodeURIComponent(votacao.id)}`}>
      <div className="flex flex-wrap items-center gap-2">
        <ChipCasa casa={votacao.casa} />
        <span className="text-apoio text-text-muted">{formatarData(votacao.data)}</span>
      </div>
      <h3 className="mt-2 line-clamp-3 text-titulo-card">{titulo}</h3>
      {votacao.proposicao && votacao.descricao && (
        <p className="mt-1 text-apoio text-text-muted">{votacao.proposicao.identificacao}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <SeloResultado resultado={votacao.resultado} />
        {votacao.casa === 'senado' && (
          <EtiquetaTipoVotacao tipo={votacao.nominal ? 'nominal' : 'secreta'} />
        )}
      </div>
      <p className="mt-3 text-apoio font-semibold text-primary">Ver placar e votos →</p>
    </CardLink>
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
