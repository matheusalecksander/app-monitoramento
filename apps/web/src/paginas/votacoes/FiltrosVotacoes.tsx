import { useState } from 'react';
import { Botao } from '@/componentes/Botao';
import { Aviso } from '@/componentes/Aviso';
import { ATALHOS, LIMITES, diasEntre, ultimosDias } from './periodo';

export interface ValoresFiltro {
  inicio?: string;
  fim?: string;
  limite: number;
}

interface Props {
  valores: ValoresFiltro;
  aoMudar: (v: Partial<ValoresFiltro> & { limpar?: ('inicio' | 'fim')[] }) => void;
}

const campo = 'min-h-11 rounded-sm border border-border-forte bg-surface px-3 text-corpo text-text';

/** Período (atalhos + datas), e quantas votações mostrar. Tudo vai para a URL. */
export function FiltrosVotacoes({ valores, aoMudar }: Props) {
  const { inicio, fim, limite } = valores;
  const padrao = !inicio && !fim;
  const [de, setDe] = useState(inicio ?? '');
  const [ate, setAte] = useState(fim ?? '');
  const [erro, setErro] = useState<string | null>(null);

  const atalhoAtivo = (dias: number) => {
    if (dias === 7 && padrao) return true;
    const ref = ultimosDias(dias);
    return inicio === ref.inicio && fim === ref.fim;
  };

  function aplicar() {
    if (!de && !ate) {
      setErro(null);
      aoMudar({ limpar: ['inicio', 'fim'] });
      return;
    }
    if (de && ate) {
      const d = diasEntre(de, ate);
      if (d === null || d < 0) {
        setErro('A data inicial precisa ser anterior ou igual à data final.');
        return;
      }
      if (d > 365) {
        setErro('O período pode ter no máximo 365 dias.');
        return;
      }
    }
    setErro(null);
    aoMudar({ inicio: de || undefined, fim: ate || undefined });
  }

  return (
    <div className="space-y-3 rounded-md border border-border bg-surface p-4">
      <div role="group" aria-label="Período" className="flex flex-wrap gap-2">
        {ATALHOS.map((a) => (
          <button
            key={a.dias}
            type="button"
            aria-pressed={atalhoAtivo(a.dias)}
            onClick={() => {
              const r = ultimosDias(a.dias);
              setDe(a.dias === 7 ? '' : r.inicio);
              setAte(a.dias === 7 ? '' : r.fim);
              setErro(null);
              if (a.dias === 7) aoMudar({ limpar: ['inicio', 'fim'] });
              else aoMudar(r);
            }}
            className={`inline-flex min-h-11 items-center rounded-pill border px-4 text-apoio font-semibold ${
              atalhoAtivo(a.dias)
                ? 'border-primary bg-primary text-on-primary'
                : 'border-border-forte bg-surface text-text hover:bg-primary-soft'
            }`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-apoio">
          De
          <input type="date" value={de} onChange={(e) => setDe(e.target.value)} className={campo} />
        </label>
        <label className="flex flex-col gap-1 text-apoio">
          Até
          <input
            type="date"
            value={ate}
            onChange={(e) => setAte(e.target.value)}
            className={campo}
          />
        </label>
        <Botao variante="secundario" onClick={aplicar}>
          Aplicar período
        </Botao>
        <label className="flex flex-col gap-1 text-apoio">
          Quantas votações mostrar
          <select
            value={limite}
            onChange={(e) => aoMudar({ limite: Number(e.target.value) })}
            className={campo}
          >
            {LIMITES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
      {erro && <Aviso tipo="alerta">{erro}</Aviso>}
    </div>
  );
}
