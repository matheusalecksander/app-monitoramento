import type { Casa } from '@/api';
import { FONTE_CASA } from '@/util/casas';
import { formatarAtualizacao } from '@/util/formatar';

interface Props {
  /** Casas que alimentaram o bloco. Sem `casa` na consulta, passe as duas. */
  casas: Casa[];
  /** Instante da última atualização com sucesso (`dataUpdatedAt` do TanStack Query). */
  atualizadoEm?: number;
}

/** "Fonte: Câmara dos Deputados — Dados Abertos · Atualizado em 29/10/2026, 14h32". */
export function RodapeFonte({ casas, atualizadoEm }: Props) {
  const fontes = casas.map((c) => FONTE_CASA[c]).join(' e ');
  return (
    <p className="mt-3 text-legenda font-normal text-text-muted">
      Fonte: {fontes}
      {atualizadoEm ? ` · Atualizado em ${formatarAtualizacao(atualizadoEm)}` : ''}
    </p>
  );
}
