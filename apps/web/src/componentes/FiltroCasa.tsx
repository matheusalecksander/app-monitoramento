import type { FiltroCasa as Valor } from '@/api';
import { useFiltroCasa } from '@/casa/useFiltroCasa';
import { IconeCheck } from './Icones';

const OPCOES: { valor: Valor; rotulo: string }[] = [
  { valor: 'ambos', rotulo: 'Ambos' },
  { valor: 'camara', rotulo: 'Câmara' },
  { valor: 'senado', rotulo: 'Senado' },
];

/** Filtro global Ambos / Câmara / Senado, ligado ao `?casa=` da URL. Selecionado: fundo azul + check. */
export function FiltroCasa() {
  const { casa, definir } = useFiltroCasa();
  return (
    <div role="group" aria-label="Mostrar dados de" className="inline-flex gap-2">
      {OPCOES.map((o) => {
        const ativo = o.valor === casa;
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={ativo}
            onClick={() => definir(o.valor)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-pill border px-4 text-apoio font-semibold ${
              ativo
                ? 'border-primary bg-primary text-on-primary'
                : 'border-border-forte bg-surface text-text hover:bg-primary-soft'
            }`}
          >
            {ativo && <IconeCheck tamanho={16} />}
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}
