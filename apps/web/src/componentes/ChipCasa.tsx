import type { Casa } from '@/api';
import { NOME_CASA_CURTO } from '@/util/casas';
import { IconeCupula, IconePredio } from './Icones';

const estilo: Record<Casa, string> = {
  camara: 'bg-camara-bg text-camara-fg',
  senado: 'bg-senado-bg text-senado-fg',
};

/** Etiqueta da Casa: ícone + nome escrito (nunca só cor). */
export function ChipCasa({ casa }: { casa: Casa }) {
  const Icone = casa === 'camara' ? IconePredio : IconeCupula;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-legenda ${estilo[casa]}`}
    >
      <Icone tamanho={14} />
      {NOME_CASA_CURTO[casa]}
    </span>
  );
}
