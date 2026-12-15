import { useSearchParams } from 'react-router-dom';
import { useVotacoes } from '@/api';
import { AvisoParcial } from '@/componentes/AvisoParcial';
import { AvisoListaVotacoesCamara, CartaoVotacao } from '@/componentes/CartaoVotacao';
import { Botao } from '@/componentes/Botao';
import { classePainel } from '@/componentes/Card';
import { EstadoConsulta } from '@/componentes/EstadoConsulta';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { FiltroCasa } from '@/componentes/FiltroCasa';
import { Pagina } from '@/componentes/Pagina';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { useFiltroCasa } from '@/casa/useFiltroCasa';
import { casasQueResponderam } from '@/util/casas';
import { FiltrosVotacoes, type ValoresFiltro } from './votacoes/FiltrosVotacoes';
import { LIMITES, LIMITE_PADRAO, ultimosDias } from './votacoes/periodo';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function PaginaVotacoes() {
  const { casaApi } = useFiltroCasa();
  const [params, setParams] = useSearchParams();

  const inicio = ISO.test(params.get('inicio') ?? '') ? params.get('inicio')! : undefined;
  const fim = ISO.test(params.get('fim') ?? '') ? params.get('fim')! : undefined;
  const limiteParam = Number(params.get('limite'));
  const limite = (LIMITES as readonly number[]).includes(limiteParam) ? limiteParam : LIMITE_PADRAO;

  const consulta = useVotacoes({ casa: casaApi, inicio, fim, limite });

  function mudar(v: Partial<ValoresFiltro> & { limpar?: ('inicio' | 'fim')[] }) {
    setParams((atual) => {
      const p = new URLSearchParams(atual);
      v.limpar?.forEach((k) => p.delete(k));
      if (v.inicio !== undefined) p.set('inicio', v.inicio);
      if (v.fim !== undefined) p.set('fim', v.fim);
      if (v.limite !== undefined) {
        if (v.limite === LIMITE_PADRAO) p.delete('limite');
        else p.set('limite', String(v.limite));
      }
      return p;
    });
  }

  return (
    <Pagina
      titulo="Votações"
      descricao="As votações mais recentes do Plenário. Abra uma para ver o placar e como cada parlamentar votou."
      naFaixa={<FiltroCasa />}
    >
      <FiltrosVotacoes valores={{ inicio, fim, limite }} aoMudar={mudar} />
      <EstadoConsulta
        consulta={consulta}
        esqueleto={4}
        titulosErro="Não foi possível carregar as votações"
      >
        {({ itens, avisos }) => (
          <div className="space-y-4">
            <AvisoParcial avisos={avisos} aoTentarDeNovo={() => void consulta.refetch()} />
            {itens.some((v) => v.casa === 'camara') && <AvisoListaVotacoesCamara />}
            {itens.length === 0 ? (
              <EstadoVazio titulo="Nenhuma votação neste período">
                Tente ampliar o período para encontrar mais votações.
                <div className="mt-3">
                  <Botao variante="secundario" onClick={() => mudar(ultimosDias(30))}>
                    Ver os últimos 30 dias
                  </Botao>
                </div>
              </EstadoVazio>
            ) : (
              <ul className={classePainel}>
                {itens.map((v) => (
                  <li key={`${v.casa}-${v.id}`}>
                    <CartaoVotacao votacao={v} />
                  </li>
                ))}
              </ul>
            )}
            <RodapeFonte
              casas={casasQueResponderam(casaApi, avisos)}
              atualizadoEm={consulta.dataUpdatedAt}
            />
          </div>
        )}
      </EstadoConsulta>
    </Pagina>
  );
}
