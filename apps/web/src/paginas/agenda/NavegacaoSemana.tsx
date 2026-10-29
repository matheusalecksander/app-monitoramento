import { Link, useSearchParams } from 'react-router-dom';
import { formatarData } from '@/util/formatar';
import { deslocarSemanas, type Periodo } from './periodo';

interface Props {
  periodo: Periodo;
  /** true quando a URL não traz `inicio`/`fim` (período padrão). */
  padrao: boolean;
}

const classe =
  'inline-flex min-h-11 items-center rounded-pill border border-border-forte bg-surface px-4 text-apoio font-semibold text-text hover:bg-primary-soft';

/** Semana anterior, atual e próxima. O período vive na URL (`?inicio=&fim=`), junto com `?casa=`. */
export function NavegacaoSemana({ periodo, padrao }: Props) {
  const [params] = useSearchParams();

  const para = (p: Periodo | null) => {
    const novo = new URLSearchParams(params);
    if (p) {
      novo.set('inicio', p.inicio);
      novo.set('fim', p.fim);
    } else {
      novo.delete('inicio');
      novo.delete('fim');
    }
    const texto = novo.toString();
    return { search: texto ? `?${texto}` : '' };
  };

  return (
    <nav aria-label="Navegar entre semanas" className="flex flex-wrap items-center gap-2">
      <Link to={para(deslocarSemanas(periodo, -1))} className={classe}>
        Semana anterior
      </Link>
      <Link to={para(null)} aria-current={padrao ? 'page' : undefined} className={classe}>
        Esta semana
      </Link>
      <Link to={para(deslocarSemanas(periodo, 1))} className={classe}>
        Próxima semana
      </Link>
      <p className="w-full text-apoio text-text-muted sm:ml-2 sm:w-auto" aria-live="polite">
        Período: {formatarData(periodo.inicio)} a {formatarData(periodo.fim)}
      </p>
    </nav>
  );
}
