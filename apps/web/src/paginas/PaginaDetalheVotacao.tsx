import { Link, useParams } from 'react-router-dom';
import { ErroDaApi, useVotacao, type Casa, type VotacaoDetalhada } from '@/api';
import { Aviso } from '@/componentes/Aviso';
import { BarraPlacar } from '@/componentes/BarraPlacar';
import { Card } from '@/componentes/Card';
import { ChipCasa } from '@/componentes/ChipCasa';
import { ErroPagina } from '@/componentes/ErroPagina';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { EtiquetaTipoVotacao } from '@/componentes/EtiquetaTipoVotacao';
import { Pagina, Secao } from '@/componentes/Pagina';
import { PlenarioDaVotacao } from '@/componentes/Plenario';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { SeloResultado } from '@/componentes/SeloResultado';
import { SeloVoto, visualDoVoto } from '@/componentes/SeloVoto';
import { SkeletonLista } from '@/componentes/Skeleton';
import { TermoGlossario } from '@/componentes/TermoGlossario';
import { useFiltroCasa } from '@/casa/useFiltroCasa';
import { ehCasa } from '@/util/casas';
import { formatarData } from '@/util/formatar';
import { semPlacarNoTexto } from './votacoes/placarNoTexto';
import { ListaDeVotos } from './votacoes/ListaDeVotos';

const MSG_SIMBOLICA = 'Votação simbólica: não há registro de como cada parlamentar votou.';
const MSG_SECRETA =
  'Votação secreta: o Senado informa quantos senadores votaram, mas não como cada um votou.';

export function PaginaDetalheVotacao() {
  const { casa, id } = useParams();
  if (!ehCasa(casa) || !id) return <NaoEncontrada />;
  return <Detalhe casa={casa} id={id} />;
}

function NaoEncontrada() {
  const { comCasaAtual } = useFiltroCasa();
  return (
    <Pagina titulo="Votação não encontrada" compartilhar={false}>
      <EstadoVazio titulo="Não encontramos essa votação">
        O endereço pode estar errado ou a votação não existe mais.
        <div className="mt-3">
          <Link to={comCasaAtual('/votacoes')} className="font-semibold text-primary underline">
            Ver a lista de votações
          </Link>
        </div>
      </EstadoVazio>
    </Pagina>
  );
}

function Detalhe({ casa, id }: { casa: Casa; id: string }) {
  const consulta = useVotacao(casa, id);

  if (consulta.isPending) {
    return (
      <Pagina titulo="Votação">
        <SkeletonLista quantidade={3} rotulo="Carregando a votação" />
      </Pagina>
    );
  }
  if (consulta.isError) {
    if (consulta.error instanceof ErroDaApi && consulta.error.status === 404) {
      return <NaoEncontrada />;
    }
    return (
      <Pagina titulo="Votação">
        <ErroPagina
          erro={consulta.error}
          titulo="Não foi possível carregar a votação"
          aoTentarDeNovo={() => void consulta.refetch()}
          ultimaAtualizacao={consulta.dataUpdatedAt}
        />
      </Pagina>
    );
  }
  return <Conteudo v={consulta.data} atualizadoEm={consulta.dataUpdatedAt} />;
}

function Conteudo({ v, atualizadoEm }: { v: VotacaoDetalhada; atualizadoEm: number }) {
  const { comCasaAtual } = useFiltroCasa();
  const { placar } = v;
  const totalPlacar = placar.sim + placar.nao + placar.abstencao + placar.outros;
  const temPlacar =
    v.tipoVotacao === 'nominal'
      ? totalPlacar > 0
      : v.tipoVotacao === 'secreta' && placar.sim + placar.nao + placar.abstencao > 0;
  const descricao = temPlacar ? semPlacarNoTexto(v.descricao) : v.descricao;
  const titulo = descricao || v.proposicao?.identificacao || 'Votação sem descrição';
  const temPresidente = v.votos.some((x) => visualDoVoto(x.voto).texto.startsWith('Presidente'));

  return (
    <Pagina
      titulo={titulo}
      destaque={
        temPlacar ? (
          <PlenarioDaVotacao
            placar={placar}
            votos={v.tipoVotacao === 'nominal' ? v.votos : undefined}
            porPartido
          />
        ) : undefined
      }
    >
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ChipCasa casa={v.casa} />
          {v.data && <span className="text-apoio text-text-muted">{formatarData(v.data)}</span>}
          <EtiquetaTipoVotacao tipo={v.tipoVotacao} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-apoio font-semibold">Resultado:</span>
          <span className="text-titulo-secao">
            <SeloResultado resultado={v.resultado} />
          </span>
        </div>
        {v.proposicao && (
          <div className="border-t border-border pt-3">
            <p className="text-apoio text-text-muted">Proposição votada</p>
            <Link
              to={comCasaAtual(
                `/proposicoes/${v.proposicao.casa}/${encodeURIComponent(v.proposicao.id)}`,
              )}
              className="font-semibold text-primary underline"
            >
              {v.proposicao.identificacao}
            </Link>
            {v.proposicao.ementa && (
              <p className="mt-1 text-apoio text-text-muted">
                <TermoGlossario termo="ementa" />: {v.proposicao.ementa}
              </p>
            )}
          </div>
        )}
      </Card>

      {v.tipoVotacao === 'simbolica' && (
        <>
          <Aviso tipo="alerta">{v.mensagem ?? MSG_SIMBOLICA}</Aviso>
          <Card>
            <h2 className="text-titulo-secao">O que é votação simbólica?</h2>
            <p className="mt-2 text-corpo">
              Na <TermoGlossario termo="votacao-simbolica" />, o presidente da sessão pede que quem
              é a favor permaneça sentado ou levante a mão. Ninguém registra o voto de cada
              parlamentar, por isso não existe placar nem lista de quem votou como. A diferença para
              a <TermoGlossario termo="votacao-nominal" /> é essa: nela, cada voto fica registrado.
            </p>
          </Card>
        </>
      )}

      {v.tipoVotacao === 'secreta' && (
        <>
          <Aviso tipo="alerta">{v.mensagem ?? MSG_SECRETA}</Aviso>
          <Secao id="secao-placar" titulo="Quantos votaram">
            {temPlacar ? (
              <>
                <BarraPlacar placar={placar} />
                <p className="text-legenda text-text-muted">Totais informados pelo Senado.</p>
              </>
            ) : (
              <p className="text-corpo">
                {v.votos.length > 0
                  ? `${v.votos.length} senadores votaram. O Senado não informou os totais de Sim e Não.`
                  : 'O Senado não informou os totais desta votação.'}
              </p>
            )}
            <p className="text-apoio text-text-muted">
              Entenda o que é a <TermoGlossario termo="votacao-secreta" />.
            </p>
          </Secao>
        </>
      )}

      {v.tipoVotacao === 'nominal' && (
        <>
          <Secao id="secao-placar" titulo="Placar">
            {temPlacar ? (
              <BarraPlacar placar={placar} />
            ) : (
              <p className="text-corpo">O placar não foi informado.</p>
            )}
            <p className="text-apoio text-text-muted">
              Esta foi uma <TermoGlossario termo="votacao-nominal" />: o voto de cada parlamentar
              fica registrado. Veja o que significam <TermoGlossario termo="abstencao" /> e{' '}
              <TermoGlossario termo="obstrucao" />.
            </p>
          </Secao>
          {v.orientacoes.length > 0 && (
            <Secao id="secao-orientacao" titulo="Como cada partido orientou">
              <p className="text-apoio text-text-muted">
                A <TermoGlossario termo="orientacao" /> é a recomendação do partido ou bloco aos
                seus parlamentares. Cada um é livre para votar de outro jeito.
              </p>
              <ul className="grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
                {v.orientacoes.map((o) => (
                  <li
                    key={`${o.partidoOuBloco}-${o.orientacao}`}
                    className="flex items-center justify-between gap-3 border-t border-border py-3"
                  >
                    <span className="font-semibold">{o.partidoOuBloco}</span>
                    <SeloVoto voto={o.orientacao} />
                  </li>
                ))}
              </ul>
            </Secao>
          )}
        </>
      )}

      {v.tipoVotacao !== 'simbolica' && (
        <Secao
          id="secao-votos"
          titulo={v.tipoVotacao === 'secreta' ? 'Quem votou' : 'Como cada parlamentar votou'}
        >
          {temPresidente && (
            <p className="text-apoio text-text-muted">
              O presidente da sessão não vota (<TermoGlossario termo="artigo-17" />
              ), salvo em situações específicas.
            </p>
          )}
          {v.votos.length === 0 ? (
            <EstadoVazio titulo="Nenhum voto registrado">
              A fonte não trouxe os votos desta votação.
            </EstadoVazio>
          ) : (
            <ListaDeVotos votos={v.votos} tipo={v.tipoVotacao} />
          )}
        </Secao>
      )}

      <RodapeFonte casas={[v.casa]} atualizadoEm={atualizadoEm} />
    </Pagina>
  );
}
