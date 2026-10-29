import type { CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAgenda } from '@/api';
import { AvisoParcial } from '@/componentes/AvisoParcial';
import { EstadoConsulta } from '@/componentes/EstadoConsulta';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { FiltroCasa } from '@/componentes/FiltroCasa';
import { Pagina } from '@/componentes/Pagina';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { useFiltroCasa } from '@/casa/useFiltroCasa';
import { casasQueResponderam } from '@/util/casas';
import { formatarDiaDaSemana } from '@/util/formatar';
import { EventoAgenda } from './agenda/EventoAgenda';
import { NavegacaoSemana } from './agenda/NavegacaoSemana';
import { agruparPorDia, lerPeriodo } from './agenda/periodo';

/** Até este tamanho o período vira uma grade semanal (desktop) com os dias vazios; acima, só os dias com evento. */
const MAX_DIAS_GRADE = 14;

export function PaginaAgenda() {
  const { casaApi } = useFiltroCasa();
  const [params] = useSearchParams();
  const { padrao, ...periodo } = lerPeriodo(params.get('inicio'), params.get('fim'));
  const consulta = useAgenda({ casa: casaApi, inicio: periodo.inicio, fim: periodo.fim });

  return (
    <Pagina
      titulo="Agenda"
      descricao="O que a Câmara e o Senado têm marcado e o que será discutido em cada sessão."
    >
      <div className="space-y-3">
        <FiltroCasa />
        <NavegacaoSemana periodo={periodo} padrao={padrao} />
      </div>
      <EstadoConsulta consulta={consulta} esqueleto={4}>
        {({ itens, avisos }) => {
          const dias = agruparPorDia(itens, periodo, true);
          const ehGrade = dias.filter((g) => g.dia !== '').length <= MAX_DIAS_GRADE;
          const grupos = ehGrade ? dias : dias.filter((g) => g.eventos.length > 0);
          return (
            <>
              <AvisoParcial avisos={avisos} aoTentarDeNovo={() => void consulta.refetch()} />
              {itens.length === 0 ? (
                <EstadoVazio titulo="Nenhuma sessão marcada nesta semana">
                  Tente a semana anterior ou a próxima, ou mude o filtro de Casa.
                </EstadoVazio>
              ) : (
                <div
                  className="space-y-6 md:grid md:gap-3 md:space-y-0 md:overflow-x-auto md:[grid-template-columns:repeat(var(--colunas),minmax(15rem,1fr))]"
                  style={{ '--colunas': grupos.length } as CSSProperties}
                >
                  {grupos.map((g) => (
                    <section
                      key={g.dia || 'sem-data'}
                      aria-label={g.dia ? formatarDiaDaSemana(g.dia) : 'Sem data definida'}
                      className={`space-y-3 ${g.eventos.length === 0 ? 'hidden md:block' : ''}`}
                    >
                      <h2 className="border-b border-border-forte pb-1 text-titulo-secao capitalize">
                        {g.dia ? formatarDiaDaSemana(g.dia) : 'Sem data definida'}
                      </h2>
                      {g.eventos.length === 0 ? (
                        <p className="text-apoio text-text-muted">Sem sessões.</p>
                      ) : (
                        g.eventos.map((e) => <EventoAgenda key={`${e.casa}-${e.id}`} evento={e} />)
                      )}
                    </section>
                  ))}
                </div>
              )}
              <RodapeFonte
                casas={casasQueResponderam(casaApi, avisos)}
                atualizadoEm={consulta.dataUpdatedAt}
              />
            </>
          );
        }}
      </EstadoConsulta>
    </Pagina>
  );
}
