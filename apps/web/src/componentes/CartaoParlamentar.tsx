import type { Parlamentar } from '@/api';
import { AvatarParlamentar } from './AvatarParlamentar';
import { CardLink } from './Card';
import { ChipCasa } from './ChipCasa';

/** Cartão de parlamentar (resultado de busca, autor, etc.), leva ao perfil. */
export function CartaoParlamentar({ parlamentar }: { parlamentar: Parlamentar }) {
  const detalhe = [parlamentar.partido, parlamentar.uf].filter(Boolean).join(' · ');
  return (
    <CardLink
      to={`/parlamentar/${parlamentar.casa}/${encodeURIComponent(parlamentar.id)}`}
      className="flex items-center gap-3"
    >
      <AvatarParlamentar nome={parlamentar.nome} fotoUrl={parlamentar.fotoUrl} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-titulo-card">{parlamentar.nome}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-apoio text-text-muted">
          <ChipCasa casa={parlamentar.casa} />
          {detalhe}
        </span>
      </span>
    </CardLink>
  );
}
