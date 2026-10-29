import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ErroDaApi, useParlamentar, type Casa } from '@/api';
import { Abas } from '@/componentes/Abas';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { ErroPagina } from '@/componentes/ErroPagina';
import { Pagina } from '@/componentes/Pagina';
import { SkeletonLista } from '@/componentes/Skeleton';
import { ehCasa } from '@/util/casas';
import { AbaPresenca } from './parlamentar/AbaPresenca';
import { AbaProjetos } from './parlamentar/AbaProjetos';
import { AbaVotos } from './parlamentar/AbaVotos';
import { CabecalhoParlamentar } from './parlamentar/CabecalhoParlamentar';
import {
  hojeEmBrasilia,
  lerPeriodo,
  limiteDeVotos,
  MAX_DIAS_PERSONALIZADO,
} from './parlamentar/periodo';

const ABAS = [
  { id: 'presenca', rotulo: 'Presença' },
  { id: 'votos', rotulo: 'Votos' },
  { id: 'projetos', rotulo: 'Projetos' },
] as const;
type IdAba = (typeof ABAS)[number]['id'];

function NaoEncontrado() {
  return (
    <Pagina titulo="Parlamentar não encontrado" compartilhar={false}>
      <EstadoVazio titulo="Não encontramos este parlamentar">
        O endereço pode estar errado ou o parlamentar não está mais na lista da Casa.{' '}
        <Link to="/" className="font-semibold text-primary underline">
          Buscar pelo nome na página inicial
        </Link>
      </EstadoVazio>
    </Pagina>
  );
}

export function PaginaParlamentar() {
  const { casa, id } = useParams();
  if (!ehCasa(casa) || !id) return <NaoEncontrado />;
  return <Perfil casa={casa} id={id} />;
}

function Perfil({ casa, id }: { casa: Casa; id: string }) {
  const consulta = useParlamentar(casa, id);
  const [params, setParams] = useSearchParams();
  const hoje = hojeEmBrasilia();
  const periodo = lerPeriodo(params, hoje);

  if (consulta.isPending) {
    return (
      <Pagina titulo="Parlamentar" compartilhar={false}>
        <SkeletonLista quantidade={2} />
      </Pagina>
    );
  }
  if (consulta.isError) {
    if (consulta.error instanceof ErroDaApi && consulta.error.status === 404) {
      return <NaoEncontrado />;
    }
    return (
      <Pagina titulo="Parlamentar" compartilhar={false}>
        <ErroPagina
          erro={consulta.error}
          titulo="Não foi possível carregar o perfil"
          aoTentarDeNovo={() => void consulta.refetch()}
          ultimaAtualizacao={consulta.dataUpdatedAt}
        />
      </Pagina>
    );
  }

  const p = consulta.data;
  const pedida = params.get('aba');
  const aba: IdAba = ABAS.some((a) => a.id === pedida) ? (pedida as IdAba) : 'presenca';

  const mudar = (alterar: (novo: URLSearchParams) => void) => {
    const novo = new URLSearchParams(params);
    alterar(novo);
    setParams(novo);
  };
  const aoEscolherAtalho = (dias: 30 | 90) =>
    mudar((n) => {
      n.delete('inicio');
      n.delete('fim');
      if (dias === 90) n.set('dias', '90');
      else n.delete('dias');
    });
  const aoEscolherIntervalo = (inicio: string, fim: string) =>
    mudar((n) => {
      n.delete('dias');
      n.set('inicio', inicio);
      n.set('fim', fim);
    });
  const comum = { casa, id, periodo, hoje, aoEscolherAtalho, aoEscolherIntervalo };

  return (
    <Pagina titulo={p.nome} descricao="Presença, votos e projetos, com dados oficiais.">
      <CabecalhoParlamentar parlamentar={p} />
      <Abas
        rotulo="Seções do perfil"
        abas={ABAS}
        ativa={aba}
        aoMudar={(novaAba) =>
          mudar((n) => {
            if (novaAba === 'presenca') n.delete('aba');
            else n.set('aba', novaAba);
          })
        }
      >
        {aba === 'presenca' && <AbaPresenca {...comum} maxDias={MAX_DIAS_PERSONALIZADO} />}
        {aba === 'votos' && <AbaVotos {...comum} maxDias={limiteDeVotos(casa)} />}
        {aba === 'projetos' && <AbaProjetos parlamentar={p} />}
      </Abas>
    </Pagina>
  );
}
