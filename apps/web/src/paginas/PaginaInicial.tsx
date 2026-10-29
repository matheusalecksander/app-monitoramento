import { Link, useSearchParams } from 'react-router-dom';
import {
  useAgenda,
  useParlamentares,
  useProposicoes,
  useVotacoes,
  type Casa,
  type ListaComAvisos,
} from '@/api';
import { useFiltroCasa } from '@/casa/useFiltroCasa';
import { AvisoParcial } from '@/componentes/AvisoParcial';
import { CartaoEvento } from '@/componentes/CartaoEvento';
import { CartaoParlamentar } from '@/componentes/CartaoParlamentar';
import { CartaoProposicao } from '@/componentes/CartaoProposicao';
import { AvisoListaVotacoesCamara, CartaoVotacao } from '@/componentes/CartaoVotacao';
import { EstadoConsulta } from '@/componentes/EstadoConsulta';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { FiltroCasa } from '@/componentes/FiltroCasa';
import { Pagina, Secao } from '@/componentes/Pagina';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { casasQueResponderam } from '@/util/casas';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const LIMITE_VOTACOES = 5;
const LIMITE_PROJETOS = 5;
const MAX_EVENTOS_NA_PAUTA = 4;
const MAX_ITENS_POR_EVENTO = 3;

function VerTodos({ para, rotulo }: { para: string; rotulo: string }) {
  return (
    <Link to={para} className="text-apoio font-semibold text-primary underline">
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
          <div className="grid gap-3 md:grid-cols-2">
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
            <div className="grid gap-3 md:grid-cols-2">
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
          <div className="grid gap-3 md:grid-cols-2">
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
          <div className="grid gap-3 md:grid-cols-2">
            {parlamentares.map((p) => (
              <CartaoParlamentar key={`${p.casa}-${p.id}`} parlamentar={p} />
            ))}
          </div>
        )}
      </BlocoLista>
    </Secao>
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
    >
      <FiltroCasa />
      {busca ? (
        <ResultadosDaBusca termo={busca} casa={casaApi} />
      ) : (
        <>
          <BlocoPauta casa={casaApi} comCasaAtual={comCasaAtual} />
          <BlocoVotacoes casa={casaApi} comCasaAtual={comCasaAtual} />
          <BlocoProjetos casa={casaApi} comCasaAtual={comCasaAtual} />
        </>
      )}
    </Pagina>
  );
}
