import { useState, type FormEvent } from 'react';
import { Botao } from '@/componentes/Botao';
import { formatarData } from '@/util/formatar';
import { validarIntervalo, type PeriodoEscolhido } from './periodo';

interface Props {
  periodo: PeriodoEscolhido;
  /** Maior intervalo aceito (dias); limita os atalhos e o intervalo personalizado. */
  maxDias: number;
  aoEscolherAtalho: (dias: 30 | 90) => void;
  aoEscolherIntervalo: (inicio: string, fim: string) => void;
  /** Hoje (AAAA-MM-DD): data máxima dos campos. */
  hoje: string;
}

const classeCampo =
  'min-h-11 rounded-sm border border-border-forte bg-surface px-3 text-corpo text-text';

/** Escolha do período: atalhos de 30 e 90 dias e intervalo personalizado. */
export function SeletorPeriodo({
  periodo,
  maxDias,
  aoEscolherAtalho,
  aoEscolherIntervalo,
  hoje,
}: Props) {
  const [aberto, setAberto] = useState(periodo.modo === 'personalizado');
  const [inicio, setInicio] = useState(periodo.inicio);
  const [fim, setFim] = useState(periodo.fim);
  const [erro, setErro] = useState<string | null>(null);

  const aplicar = (e: FormEvent) => {
    e.preventDefault();
    const problema = validarIntervalo(inicio, fim, maxDias);
    setErro(problema);
    if (!problema) aoEscolherIntervalo(inicio, fim);
  };

  const atalho = (dias: 30 | 90) => {
    const ativo = periodo.modo === 'atalho' && periodo.dias === dias;
    return (
      <button
        key={dias}
        type="button"
        aria-pressed={ativo}
        onClick={() => {
          setAberto(false);
          setErro(null);
          aoEscolherAtalho(dias);
        }}
        className={`min-h-11 rounded-pill border px-4 text-apoio font-semibold ${
          ativo
            ? 'border-primary bg-primary text-on-primary'
            : 'border-border-forte bg-surface text-text hover:bg-primary-soft'
        }`}
      >
        Últimos {dias} dias
      </button>
    );
  };

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Período" className="flex flex-wrap items-center gap-2">
        {atalho(30)}
        {maxDias >= 90 && atalho(90)}
        <button
          type="button"
          aria-pressed={periodo.modo === 'personalizado'}
          aria-expanded={aberto}
          onClick={() => {
            if (!aberto) {
              setInicio(periodo.inicio);
              setFim(periodo.fim);
            }
            setAberto((v) => !v);
          }}
          className={`min-h-11 rounded-pill border px-4 text-apoio font-semibold ${
            periodo.modo === 'personalizado'
              ? 'border-primary bg-primary text-on-primary'
              : 'border-border-forte bg-surface text-text hover:bg-primary-soft'
          }`}
        >
          Escolher datas
        </button>
      </div>
      {aberto && (
        <form onSubmit={aplicar} className="flex flex-wrap items-end gap-3">
          <label className="text-apoio">
            <span className="block font-semibold">De</span>
            <input
              type="date"
              value={inicio}
              max={hoje}
              onChange={(e) => setInicio(e.target.value)}
              className={classeCampo}
            />
          </label>
          <label className="text-apoio">
            <span className="block font-semibold">Até</span>
            <input
              type="date"
              value={fim}
              max={hoje}
              onChange={(e) => setFim(e.target.value)}
              className={classeCampo}
            />
          </label>
          <Botao type="submit">Aplicar</Botao>
        </form>
      )}
      {erro && (
        <p role="alert" className="text-apoio font-semibold text-rejeitada-fg">
          {erro}
        </p>
      )}
      <p className="text-apoio text-text-muted">
        Período: {formatarData(periodo.inicio)} a {formatarData(periodo.fim)}
      </p>
    </div>
  );
}
