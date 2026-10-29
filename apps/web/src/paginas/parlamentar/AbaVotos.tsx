import { Link } from 'react-router-dom';
import type { Casa } from '@/api';
import { useVotosDoParlamentar } from '@/api';
import { Aviso } from '@/componentes/Aviso';
import { AvisoParcial } from '@/componentes/AvisoParcial';
import { Botao } from '@/componentes/Botao';
import { Card } from '@/componentes/Card';
import { EstadoConsulta } from '@/componentes/EstadoConsulta';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { SeloVoto } from '@/componentes/SeloVoto';
import { TermoGlossario } from '@/componentes/TermoGlossario';
import { formatarData, plural } from '@/util/formatar';
import { diasEntre, MAX_DIAS_VOTOS_CAMARA, type PeriodoEscolhido } from './periodo';
import { SeletorPeriodo } from './SeletorPeriodo';

interface Props {
  casa: Casa;
  id: string;
  periodo: PeriodoEscolhido;
  hoje: string;
  maxDias: number;
  aoEscolherAtalho: (dias: 30 | 90) => void;
  aoEscolherIntervalo: (inicio: string, fim: string) => void;
}

export function AbaVotos({ casa, id, periodo, hoje, maxDias, ...acoes }: Props) {
  const longoDemais = diasEntre(periodo.inicio, periodo.fim) > maxDias;
  const consulta = useVotosDoParlamentar(
    casa,
    id,
    { inicio: periodo.inicio, fim: periodo.fim },
    { habilitado: !longoDemais },
  );
  return (
    <div className="space-y-4">
      <SeletorPeriodo periodo={periodo} hoje={hoje} maxDias={maxDias} {...acoes} />
      {casa === 'camara' && (
        <Aviso tipo="info" titulo={`Período de até ${MAX_DIAS_VOTOS_CAMARA} dias`}>
          Na Câmara não existe uma lista de votos por deputado: buscamos as votações do Plenário uma
          a uma. Para a consulta não ficar lenta, o período dos votos tem no máximo{' '}
          {MAX_DIAS_VOTOS_CAMARA} dias.
        </Aviso>
      )}
      {longoDemais ? (
        <EstadoVazio titulo={`O período passa de ${maxDias} dias`}>
          <p>Escolha um período menor para ver os votos.</p>
          <Botao className="mt-3" onClick={() => acoes.aoEscolherAtalho(90)} variante="secundario">
            Ver os últimos {MAX_DIAS_VOTOS_CAMARA} dias
          </Botao>
        </EstadoVazio>
      ) : (
        <EstadoConsulta consulta={consulta}>
          {({ itens, avisos, votacoesNoPeriodo }) => (
            <div className="space-y-4">
              <AvisoParcial avisos={avisos} aoTentarDeNovo={() => void consulta.refetch()} />
              {itens.length === 0 ? (
                <EstadoVazio titulo="Nenhum voto registrado no período">
                  {votacoesNoPeriodo > 0
                    ? `Houve ${plural(votacoesNoPeriodo, 'votação', 'votações')} no período, mas sem registro de voto deste parlamentar. Votações simbólicas não registram votos individuais.`
                    : 'Não houve votações no período. Tente um período maior.'}
                </EstadoVazio>
              ) : (
                <>
                  <p className="text-apoio text-text-muted">
                    {plural(itens.length, 'voto', 'votos')} em{' '}
                    {plural(votacoesNoPeriodo, 'votação', 'votações')} no período. Só aparecem
                    votações <TermoGlossario termo="votacao-nominal">nominais</TermoGlossario>.
                  </p>
                  <ul className="space-y-3">
                    {itens.map(({ votacao, voto }) => (
                      <li key={`${votacao.casa}-${votacao.id}`}>
                        <Card className="space-y-2">
                          <p className="text-apoio text-text-muted">{formatarData(votacao.data)}</p>
                          <p className="text-titulo-card">
                            {votacao.descricao ??
                              votacao.proposicao?.identificacao ??
                              'Votação sem descrição'}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <SeloVoto voto={voto.voto} explicacao={voto.votoExplicado} />
                            <Link
                              to={`/votacoes/${votacao.casa}/${encodeURIComponent(votacao.id)}`}
                              className="inline-flex min-h-8 items-center text-apoio font-semibold text-primary underline"
                            >
                              Ver a votação
                            </Link>
                          </div>
                        </Card>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <RodapeFonte casas={[casa]} atualizadoEm={consulta.dataUpdatedAt} />
            </div>
          )}
        </EstadoConsulta>
      )}
    </div>
  );
}
