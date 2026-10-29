import { useState, type FormEvent } from 'react';
import { tipoPorExtenso } from '@/glossario/termos';
import { Botao } from '@/componentes/Botao';
import { OPCOES_PERIODO } from './periodo';

export const TIPOS = ['PL', 'PEC', 'PLP', 'MPV'] as const;

interface Props {
  periodo: number;
  tipos: string[];
  q: string;
  aoMudarPeriodo: (dias: number) => void;
  aoMudarTipos: (tipos: string[]) => void;
  aoBuscar: (q: string) => void;
}

const campo = 'min-h-11 rounded-sm border border-border-forte bg-surface px-3 text-corpo text-text';

/** Período, tipo e busca por termo. Tudo vai para a URL (quem chama cuida disso). */
export function FiltrosProposicoes({
  periodo,
  tipos,
  q,
  aoMudarPeriodo,
  aoMudarTipos,
  aoBuscar,
}: Props) {
  const [texto, setTexto] = useState(q);
  const [qAnterior, setQAnterior] = useState(q);
  if (q !== qAnterior) {
    // URL mudou por fora (voltar do navegador): o campo acompanha
    setQAnterior(q);
    setTexto(q);
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    aoBuscar(texto.trim());
  };
  const alternar = (sigla: string) =>
    aoMudarTipos(tipos.includes(sigla) ? tipos.filter((t) => t !== sigla) : [...tipos, sigla]);

  return (
    <div className="space-y-4">
      <form role="search" onSubmit={enviar} className="flex flex-wrap gap-2">
        <label htmlFor="busca-proposicoes" className="sr-only">
          Buscar por assunto ou palavra
        </label>
        <input
          id="busca-proposicoes"
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar por assunto ou palavra"
          className={`${campo} min-w-0 flex-1 basis-64`}
        />
        <Botao type="submit">Buscar</Botao>
      </form>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <div>
          <label htmlFor="periodo-proposicoes" className="block text-apoio font-semibold">
            Período
          </label>
          <select
            id="periodo-proposicoes"
            value={periodo}
            onChange={(e) => aoMudarPeriodo(Number(e.target.value))}
            className={`${campo} mt-1`}
          >
            {OPCOES_PERIODO.map((o) => (
              <option key={o.dias} value={o.dias}>
                {o.rotulo}
              </option>
            ))}
          </select>
        </div>
        <fieldset>
          <legend className="text-apoio font-semibold">Tipo de projeto</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {TIPOS.map((sigla) => {
              const ativo = tipos.includes(sigla);
              return (
                <label
                  key={sigla}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border px-4 text-apoio font-semibold focus-within:outline focus-within:outline-2 ${
                    ativo
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-border-forte bg-surface text-text hover:bg-primary-soft'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={ativo}
                    onChange={() => alternar(sigla)}
                  />
                  {tipoPorExtenso(sigla)} ({sigla})
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
