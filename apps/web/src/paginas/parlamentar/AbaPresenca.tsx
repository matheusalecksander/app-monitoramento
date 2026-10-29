import type { Casa, Evento, PresencaParlamentar, SituacaoNaSessao } from '@/api';
import { usePresenca } from '@/api';
import { Aviso } from '@/componentes/Aviso';
import { Card } from '@/componentes/Card';
import { EstadoConsulta } from '@/componentes/EstadoConsulta';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { TermoGlossario } from '@/componentes/TermoGlossario';
import { NOME_CASA_CURTO } from '@/util/casas';
import { formatarData, formatarDataHora, plural } from '@/util/formatar';
import type { PeriodoEscolhido } from './periodo';
import { SeletorPeriodo } from './SeletorPeriodo';

export function formatarPercentual(valor: number): string {
  return `${valor.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}%`;
}

const ROTULO_SITUACAO: Record<SituacaoNaSessao, string> = {
  presente: 'Votou',
  ausente: 'Ausente',
  ausenteJustificada: 'Ausência justificada',
  afastado: 'Licença ou afastamento (fora da conta)',
};

function BarraSenado({ p }: { p: PresencaParlamentar }) {
  const justificadas = p.ausenciasJustificadas ?? 0;
  const partes = [
    { chave: 'votou', rotulo: 'Votou', n: p.presencas, barra: 'bg-voto-sim' },
    { chave: 'just', rotulo: 'Ausência justificada', n: justificadas, barra: 'bg-voto-abs' },
    { chave: 'aus', rotulo: 'Ausente', n: p.ausencias, barra: 'bg-voto-aus' },
  ];
  const total = partes.reduce((s, x) => s + x.n, 0);
  const resumo = partes.map((x) => `${x.rotulo} ${x.n}`).join(', ');
  return (
    <div>
      <div
        role="img"
        aria-label={`Sessões consideradas: ${resumo}`}
        className="flex h-3 w-full overflow-hidden rounded-pill bg-neutro-bg"
      >
        {total > 0 &&
          partes
            .filter((x) => x.n > 0)
            .map((x) => (
              <div key={x.chave} className={x.barra} style={{ width: `${(x.n / total) * 100}%` }} />
            ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-apoio">
        {partes.map((x) => (
          <li key={x.chave} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-3 rounded-sm ${x.barra}`} />
            {x.rotulo} {x.n}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResumoCamara({ p }: { p: PresencaParlamentar }) {
  return (
    <>
      <p className="text-apoio font-semibold text-text-muted">Presença em sessões do Plenário</p>
      <Percentual valor={p.percentual} />
      <p>
        Registrou presença em {p.presencas} de {p.sessoesNoPeriodo}{' '}
        <TermoGlossario termo="sessao-deliberativa">sessões deliberativas</TermoGlossario> do{' '}
        <TermoGlossario termo="plenario" />.
      </p>
      <p className="text-apoio text-text-muted">
        Licenças e afastamentos não são descontados: se o deputado estava de licença, essas sessões
        continuam na conta.
      </p>
    </>
  );
}

function ResumoSenado({ p }: { p: PresencaParlamentar }) {
  const justificadas = p.ausenciasJustificadas ?? 0;
  const fora = p.sessoesComAfastamento ?? 0;
  return (
    <>
      <p className="text-apoio font-semibold text-text-muted">
        Indicador de presença em{' '}
        <TermoGlossario termo="votacao-nominal">votações nominais</TermoGlossario>
      </p>
      <Percentual valor={p.percentual} />
      <p>
        Votou em {p.presencas} de{' '}
        {plural(p.sessoesNoPeriodo, 'sessão considerada', 'sessões consideradas')}.
      </p>
      <BarraSenado p={p} />
      <p className="text-apoio text-text-muted">
        <TermoGlossario termo="ausencia-justificada">Ausências justificadas</TermoGlossario>{' '}
        (atividade parlamentar, AP, e missão oficial, MIS) aparecem separadas, mas contam como falta
        no percentual{justificadas > 0 ? ` (${justificadas} no período)` : ''}.
      </p>
      <p className="text-apoio text-text-muted">
        Licenças e afastamentos ficam fora da conta
        {fora > 0 ? `: ${plural(fora, 'sessão', 'sessões')} no período` : ''}.
      </p>
      <Aviso tipo="alerta" titulo="Não é a frequência oficial">
        Este número usa só as votações nominais do Senado. Ele não substitui a frequência registrada
        pela própria Casa.
      </Aviso>
    </>
  );
}

function Percentual({ valor }: { valor: number | null }) {
  return valor === null ? (
    <p className="text-titulo-pagina" aria-label="Sem percentual">
      —
    </p>
  ) : (
    <p className="text-5xl font-bold text-primary" data-testid="percentual">
      {formatarPercentual(valor)}
    </p>
  );
}

function ListaSessoesCamara({ eventos }: { eventos: Evento[] }) {
  if (eventos.length === 0) {
    return <p className="text-apoio text-text-muted">Nenhuma presença registrada no período.</p>;
  }
  return (
    <ul className="divide-y divide-border rounded-md border border-border bg-surface">
      {eventos.map((e) => (
        <li key={e.id} className="p-3">
          <p className="text-apoio text-text-muted">{formatarDataHora(e.inicio)}</p>
          <p className="text-corpo">{e.descricao ?? e.tipo ?? 'Sessão do Plenário'}</p>
        </li>
      ))}
    </ul>
  );
}

function ListaSessoesSenado({ sessoes }: { sessoes: NonNullable<PresencaParlamentar['sessoes']> }) {
  if (sessoes.length === 0) {
    return (
      <p className="text-apoio text-text-muted">Nenhuma sessão com votação nominal no período.</p>
    );
  }
  return (
    <ul className="divide-y divide-border rounded-md border border-border bg-surface">
      {sessoes.map((s) => (
        <li key={s.codigoSessao} className="flex flex-wrap items-center justify-between gap-2 p-3">
          <span className="text-corpo">Sessão de {formatarData(s.data)}</span>
          <span className="text-apoio font-semibold">{ROTULO_SITUACAO[s.situacao]}</span>
        </li>
      ))}
    </ul>
  );
}

function ComoCalculamos({ casa, texto }: { casa: Casa; texto: string }) {
  return (
    <Card como="section" aria-labelledby="como-calculamos" className="space-y-2">
      <h3 id="como-calculamos" className="text-titulo-card">
        Como calculamos
      </h3>
      <p className="text-apoio">{texto}</p>
      <p className="text-apoio font-semibold">
        Não compare o percentual do {NOME_CASA_CURTO[casa]} com o da outra Casa: cada uma usa um
        método diferente.
      </p>
    </Card>
  );
}

interface Props {
  casa: Casa;
  id: string;
  periodo: PeriodoEscolhido;
  hoje: string;
  aoEscolherAtalho: (dias: 30 | 90) => void;
  aoEscolherIntervalo: (inicio: string, fim: string) => void;
  maxDias: number;
}

export function AbaPresenca({ casa, id, periodo, hoje, maxDias, ...acoes }: Props) {
  const consulta = usePresenca(casa, id, { inicio: periodo.inicio, fim: periodo.fim });
  return (
    <div className="space-y-4">
      <SeletorPeriodo periodo={periodo} hoje={hoje} maxDias={maxDias} {...acoes} />
      <EstadoConsulta consulta={consulta}>
        {(p) => (
          <div className="space-y-4">
            {p.percentual === null && p.sessoesNoPeriodo === 0 ? (
              <EstadoVazio titulo="Sem sessões no período">
                Não houve sessões para calcular a presença neste período. Tente um período maior.
              </EstadoVazio>
            ) : (
              <Card como="section" aria-label="Presença" className="space-y-2">
                {casa === 'camara' ? <ResumoCamara p={p} /> : <ResumoSenado p={p} />}
              </Card>
            )}
            <ComoCalculamos casa={casa} texto={p.metodologia} />
            <section aria-labelledby="sessoes-titulo" className="space-y-2">
              <h3 id="sessoes-titulo" className="text-titulo-card">
                {casa === 'camara' ? 'Sessões em que esteve presente' : 'Sessões do período'}
              </h3>
              {casa === 'camara' ? (
                <ListaSessoesCamara eventos={p.eventos} />
              ) : (
                <ListaSessoesSenado sessoes={p.sessoes ?? []} />
              )}
            </section>
            <RodapeFonte casas={[casa]} atualizadoEm={consulta.dataUpdatedAt} />
          </div>
        )}
      </EstadoConsulta>
    </div>
  );
}
