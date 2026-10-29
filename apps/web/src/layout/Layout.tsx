import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { comCasa, useFiltroCasa, useRestaurarCasa } from '@/casa/useFiltroCasa';
import {
  IconeBusca,
  IconeCalendario,
  IconeCasa,
  IconeDocumento,
  IconeLivro,
  IconeUrna,
} from '@/componentes/Icones';

const ITENS = [
  { para: '/', rotulo: 'Início', Icone: IconeCasa, fim: true },
  { para: '/votacoes', rotulo: 'Votações', Icone: IconeUrna },
  { para: '/agenda', rotulo: 'Agenda', Icone: IconeCalendario },
  { para: '/proposicoes', rotulo: 'Projetos', Icone: IconeDocumento },
  { para: '/glossario', rotulo: 'Glossário', Icone: IconeLivro },
] as const;

/** Busca de parlamentar: leva a `/?busca=termo` (resultados na própria Início). Sempre visível no topo. */
function BuscaParlamentar() {
  const navegar = useNavigate();
  const { casa } = useFiltroCasa();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const termoNaUrl = pathname === '/' ? (params.get('busca') ?? '') : '';
  const [texto, setTexto] = useState(termoNaUrl);

  useEffect(() => setTexto(termoNaUrl), [termoNaUrl]);

  function enviar(e: FormEvent) {
    e.preventDefault();
    const termo = texto.trim();
    navegar(comCasa(termo ? `/?busca=${encodeURIComponent(termo)}` : '/', casa));
  }

  return (
    <form role="search" onSubmit={enviar} className="flex w-full gap-2 md:max-w-sm">
      <label htmlFor="busca-parlamentar" className="sr-only">
        Buscar deputado ou senador
      </label>
      <input
        id="busca-parlamentar"
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar deputado ou senador"
        autoComplete="off"
        className="min-h-11 min-w-0 flex-1 rounded-sm border border-border-forte bg-surface px-3 text-corpo placeholder:text-text-muted"
      />
      <button
        type="submit"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-sm bg-primary px-4 text-apoio font-semibold text-on-primary hover:bg-primary/90"
      >
        <IconeBusca tamanho={18} />
        Buscar
      </button>
    </form>
  );
}

/** Navegação do topo (desktop). */
function NavTopo() {
  const { comCasaAtual } = useFiltroCasa();
  return (
    <nav aria-label="Navegação principal" className="hidden md:block">
      <ul className="flex gap-1">
        {ITENS.map(({ para, rotulo, ...resto }) => (
          <li key={para}>
            <NavLink
              to={comCasaAtual(para)}
              end={'fim' in resto}
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center rounded-sm px-3 text-corpo font-semibold ${
                  isActive ? 'bg-primary-soft text-primary' : 'text-text hover:bg-primary-soft'
                }`
              }
            >
              {rotulo}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Barra inferior fixa (mobile). */
function NavInferior() {
  const { comCasaAtual } = useFiltroCasa();
  return (
    <nav
      aria-label="Navegação principal (rodapé)"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITENS.map(({ para, rotulo, Icone, ...resto }) => (
          <li key={para}>
            <NavLink
              to={comCasaAtual(para)}
              end={'fim' in resto}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-mini font-semibold ${
                  isActive ? 'text-primary' : 'text-text-muted'
                }`
              }
            >
              <Icone tamanho={22} />
              {rotulo}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Layout() {
  useRestaurarCasa();
  const { pathname, hash } = useLocation();
  const { comCasaAtual } = useFiltroCasa();

  useEffect(() => {
    if (!hash) window.scrollTo?.(0, 0);
  }, [pathname, hash]);

  return (
    <div className="min-h-dvh bg-bg">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-3 focus:py-2 focus:text-on-primary"
      >
        Ir para o conteúdo
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-6">
          <Link to={comCasaAtual('/')} className="text-titulo-card font-bold text-text">
            Monitor do Congresso
          </Link>
          <NavTopo />
          <div className="md:ml-auto md:flex-1 md:flex md:justify-end">
            <BuscaParlamentar />
          </div>
        </div>
      </header>
      <main id="conteudo" className="mx-auto max-w-5xl px-4 pb-24 pt-5 md:pb-10">
        <Outlet />
      </main>
      <NavInferior />
    </div>
  );
}
