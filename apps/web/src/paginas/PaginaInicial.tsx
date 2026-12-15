import { Link, useSearchParams } from 'react-router-dom';
import {
  useAgenda,
  useParlamentares,
  useProposicoes,
  useVotacao,
  useVotacoes,
  type Casa,
  type ListaComAvisos,
  type Votacao,
} from '@/api';
import { useFiltroCasa } from '@/casa/useFiltroCasa';
import { AvisoParcial } from '@/componentes/AvisoParcial';
import { CartaoEvento } from '@/componentes/CartaoEvento';
import { CartaoParlamentar } from '@/componentes/CartaoParlamentar';
import { CartaoProposicao } from '@/componentes/CartaoProposicao';
import { AvisoListaVotacoesCamara, CartaoVotacao } from '@/componentes/CartaoVotacao';
import { classePainel } from '@/componentes/Card';
import { EstadoConsulta } from '@/componentes/EstadoConsulta';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { FiltroCasa } from '@/componentes/FiltroCasa';
import { Pagina, Secao } from '@/componentes/Pagina';
import { PlenarioDaVotacao, PlenarioVazio } from '@/componentes/Plenario';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { casasQueResponderam } from '@/util/casas';
import { formatarData } from '@/util/formatar';
import { ultimosDias } from './votacoes/periodo';
import { semPlacarNoTexto, temPlacarNaLista } from './votacoes/placarNoTexto';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const LIMITE_VOTACOES = 5;
const LIMITE_PROJETOS = 5;
const MAX_EVENTOS_NA_PAUTA = 4;
const MAX_ITENS_POR_EVENTO = 3;

function VerTodos({ para, rotulo }: { para: string; rotulo: string }) {
  return (
    <Link to={para} className="shrink-0 text-apoio font-semibold text-primary underline">
      {rotulo}
    </Link>
  );
}

interface BlocoListaProps<T> {
  consulta: UseQueryResult<ListaComAvisos<T>>;
  casa: Casa | undefined;
  vazio: ReactNode;
  children: (itens: T[]) => ReactNode;
}

/** Corpo comum dos blocos de lista: avisos parciais no topo, vazio, itens e rodapé de fonte. */
function BlocoLista<T>({ consulta, casa, vazio, children }: BlocoListaProps<T>) {
  return (
    <EstadoConsulta consulta={consulta}>
      {({ itens, avisos }) => (
        <div className="space-y-3">
          <AvisoParcial avisos={avisos} aoTentarDeNovo={() => void consulta.refetch()} />
          {itens.length === 0 ? vazio : children(itens)}
          <RodapeFonte
            casas={casasQueResponderam(casa, avisos)}
            atualizadoEm={consulta.dataUpdatedAt}
          />
        </div>
      )}
    </EstadoConsulta>
  );
}

function BlocoPauta({ casa, comCasaAtual }: { casa?: Casa; comCasaAtual: (c: string) => string }) {
  const consulta = useAgenda({ casa });
  return (
    <Secao
      id="pauta"
      titulo="O que está na pauta esta semana"
      acao={<VerTodos para={comCasaAtual('/agenda')} rotulo="Ver agenda" />}
    >
      <BlocoLista
        consulta={consulta}
        casa={casa}
        vazio={
          <EstadoVazio titulo="Nenhuma sessão na pauta desta semana">
            Quando houver sessões marcadas, elas aparecem aqui.
          </EstadoVazio>
        }
      >
        {(eventos) => (
          <div className={classePainel}>
            {eventos.slice(0, MAX_EVENTOS_NA_PAUTA).map((e) => (
              <CartaoEvento key={`${e.casa}-${e.id}`} evento={e} maxItens={MAX_ITENS_POR_EVENTO} />
            ))}
          </div>
        )}
      </BlocoLista>
    </Secao>
  );
}

function BlocoVotacoes({
  casa,
  comCasaAtual,
}: {
  casa?: Casa;
  comCasaAtual: (c: string) => string;
}) {
  const consulta = useVotacoes({ casa, limite: LIMITE_VOTACOES });
  return (
    <Secao
      id="votacoes"
      titulo="Últimas votações"
      acao={<VerTodos para={comCasaAtual('/votacoes')} rotulo="Ver todas" />}
    >
      <BlocoLista
        consulta={consulta}
        casa={casa}
        vazio={
          <EstadoVazio titulo="Nenhuma votação nos últimos dias">
            Quando o Congresso votar, o resultado aparece aqui.
          </EstadoVazio>
        }
      >
        {(votacoes) => (
          <>
            {votacoes.some((v) => v.casa === 'camara') && <AvisoListaVotacoesCamara />}
            <div className={classePainel}>
              {votacoes.map((v) => (
                <CartaoVotacao key={`${v.casa}-${v.id}`} votacao={v} />
              ))}
            </div>
          </>
        )}
      </BlocoLista>
    </Secao>
  );
}

function BlocoProjetos({
  casa,
  comCasaAtual,
}: {
  casa?: Casa;
  comCasaAtual: (c: string) => string;
}) {
  const consulta = useProposicoes({ casa, limite: LIMITE_PROJETOS });
  return (
    <Secao
      id="projetos"
      titulo="Projetos apresentados recentemente"
      acao={<VerTodos para={comCasaAtual('/proposicoes')} rotulo="Ver todos" />}
    >
      <BlocoLista
        consulta={consulta}
        casa={casa}
        vazio={
          <EstadoVazio titulo="Nenhum projeto apresentado no período">
            Os projetos novos aparecem aqui assim que forem protocolados.
          </EstadoVazio>
        }
      >
        {(projetos) => (
          <div className={classePainel}>
            {projetos.map((p) => (
              <CartaoProposicao key={`${p.casa}-${p.id}`} proposicao={p} />
            ))}
          </div>
        )}
      </BlocoLista>
    </Secao>
  );
}

function ResultadosDaBusca({ termo, casa }: { termo: string; casa?: Casa }) {
  const consulta = useParlamentares({ casa, nome: termo });
  const { comCasaAtual } = useFiltroCasa();
  return (
    <Secao
      id="resultados"
      titulo={`Resultados para “${termo}”`}
      acao={<VerTodos para={comCasaAtual('/')} rotulo="Voltar ao início" />}
    >
      <BlocoLista
        consulta={consulta}
        casa={casa}
        vazio={
          <EstadoVazio titulo="Nenhum parlamentar encontrado">
            Confira a grafia ou tente só o primeiro nome. A busca procura deputados e senadores em
            exercício.
          </EstadoVazio>
        }
      >
        {(parlamentares) => (
          <div className="grid gap-4 md:grid-cols-2">
            {parlamentares.map((p) => (
              <CartaoParlamentar key={`${p.casa}-${p.id}`} parlamentar={p} />
            ))}
          </div>
        )}
      </BlocoLista>
    </Secao>
  );
}

/**
 * Plenário da última votação com placar, na Casa do filtro. A lista traz o placar do Senado em campo
 * próprio e o da Câmara no texto. Falha aqui não gera erro: as listas abaixo já avisam.
 */
function UltimoPlacar({ casa }: { casa?: Casa }) {
  const consulta = useVotacoes({ casa, ...ultimosDias(29), limite: 50 });
  const ultima = consulta.data?.itens.find(temPlacarNaLista);
  if (!ultima) return <PlenarioVazio cadeiras={casa === 'senado' ? 81 : 513} />;
  return <PlenarioDaUltima key={`${ultima.casa}-${ultima.id}`} votacao={ultima} />;
}

function PlenarioDaUltima({ votacao }: { votacao: Votacao }) {
  const consulta = useVotacao(votacao.casa, votacao.id);
  const v = consulta.data;
  if (!v) return <PlenarioVazio cadeiras={votacao.casa === 'senado' ? 81 : 513} />;
  return (
    <figure>
      <PlenarioDaVotacao placar={v.placar} votos={v.votos} />
      <figcaption className="mx-auto mt-6 max-w-2xl text-center">
        <Link
          to={`/votacoes/${v.casa}/${encodeURIComponent(v.id)}`}
          className="line-clamp-2 text-lg font-semibold text-primary underline underline-offset-4"
        >
          {[v.proposicao?.identificacao, semPlacarNoTexto(v.descricao)]
            .filter(Boolean)
            .join(': ') || 'Ver a votação'}
        </Link>
        <p className="mt-2 text-apoio text-text-muted">
          Última votação com placar {v.casa === 'camara' ? 'na Câmara' : 'no Senado'}, em{' '}
          {formatarData(v.data)}
        </p>
      </figcaption>
    </figure>
  );
}

export function PaginaInicial() {
  const [params] = useSearchParams();
  const busca = (params.get('busca') ?? '').trim();
  const { casaApi, comCasaAtual } = useFiltroCasa();

  return (
    <Pagina
      titulo={busca ? 'Busca de parlamentares' : 'Acompanhe o que o Congresso está fazendo'}
      descricao={
        busca
          ? undefined
          : 'Veja o que está na pauta, como foram as votações e quais projetos chegaram, na Câmara e no Senado.'
      }
      naFaixa={<FiltroCasa />}
      destaque={busca ? undefined : <UltimoPlacar casa={casaApi} />}
    >
      {busca ? (
        <ResultadosDaBusca termo={busca} casa={casaApi} />
      ) : (
        <>
          <BlocoPauta casa={casaApi} comCasaAtual={comCasaAtual} />
          <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <BlocoVotacoes casa={casaApi} comCasaAtual={comCasaAtual} />
            <BlocoProjetos casa={casaApi} comCasaAtual={comCasaAtual} />
          </div>
        </>
      )}
    </Pagina>
  );
}
