import type { Placar } from '@/api';

const SEGMENTOS = [
  { chave: 'sim', rotulo: 'Sim', barra: 'bg-voto-sim' },
  { chave: 'nao', rotulo: 'Não', barra: 'bg-voto-nao' },
  { chave: 'abstencao', rotulo: 'Abstenção', barra: 'bg-voto-abs' },
  { chave: 'outros', rotulo: 'Outros', barra: 'bg-voto-aus' },
] as const;

/**
 * Placar em 4 segmentos, com legenda escrita ("Sim 312"). Segmento zerado some.
 * Não use em votação simbólica (sem placar): omita o componente.
 */
export function BarraPlacar({ placar }: { placar: Placar }) {
  const total = SEGMENTOS.reduce((s, x) => s + placar[x.chave], 0);
  const presentes = SEGMENTOS.filter((s) => placar[s.chave] > 0);
  const resumo = SEGMENTOS.map((s) => `${s.rotulo} ${placar[s.chave]}`).join(', ');

  return (
    <div>
      <div
        role="img"
        aria-label={`Placar: ${resumo}`}
        className="flex h-5 w-full overflow-hidden rounded-pill bg-neutro-bg"
      >
        {total > 0 &&
          presentes.map((s) => (
            <div
              key={s.chave}
              className={s.barra}
              style={{ width: `${(placar[s.chave] / total) * 100}%` }}
            />
          ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-corpo font-semibold">
        {presentes.map((s) => (
          <li key={s.chave} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-3 rounded-sm ${s.barra}`} />
            {s.rotulo} {placar[s.chave]}
          </li>
        ))}
      </ul>
    </div>
  );
}
