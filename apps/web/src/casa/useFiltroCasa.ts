import { useCallback, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import type { Casa, FiltroCasa } from '@/api';
import { ehCasa } from '@/util/casas';

const CHAVE = 'monitor.casa';

function lerSalvo(): FiltroCasa {
  try {
    const v = window.localStorage.getItem(CHAVE);
    return v === 'camara' || v === 'senado' ? v : 'ambos';
  } catch {
    return 'ambos';
  }
}

function salvar(casa: FiltroCasa): void {
  try {
    window.localStorage.setItem(CHAVE, casa);
  } catch {
    // armazenamento bloqueado: o filtro continua valendo pela URL
  }
}

/** Acrescenta `?casa=` a um caminho (ou `&casa=`, se já houver busca). "ambos" não vai para a URL. */
export function comCasa(caminho: string, casa: FiltroCasa): string {
  if (casa === 'ambos') return caminho;
  const [semHash, hash] = caminho.split('#') as [string, string | undefined];
  const url = `${semHash}${semHash.includes('?') ? '&' : '?'}casa=${casa}`;
  return hash ? `${url}#${hash}` : url;
}

/**
 * Filtro global Ambos/Câmara/Senado.
 * A URL (`?casa=`) é a fonte da verdade, para o link compartilhado mostrar o mesmo recorte.
 * O localStorage (protegido por try/catch) só devolve a última escolha quando se abre o app
 * numa URL sem `casa` (ver `RestaurarCasa`) e vale de apoio quando a URL não a traz.
 */
export function useFiltroCasa() {
  const [params, setParams] = useSearchParams();
  const doParam = params.get('casa');
  const casa: FiltroCasa = ehCasa(doParam) ? doParam : 'ambos';

  const definir = useCallback(
    (nova: FiltroCasa) => {
      salvar(nova);
      setParams(
        (atual) => {
          const p = new URLSearchParams(atual);
          if (nova === 'ambos') p.delete('casa');
          else p.set('casa', nova);
          return p;
        },
        { replace: false },
      );
    },
    [setParams],
  );

  return {
    casa,
    /** Valor pronto para a API: indefinido quando é "ambos". */
    casaApi: (casa === 'ambos' ? undefined : casa) as Casa | undefined,
    definir,
    /** Mantém o filtro ao navegar: `<Link to={comCasaAtual('/votacoes')}>`. */
    comCasaAtual: (caminho: string) => comCasa(caminho, casa),
  };
}

const ROTAS_COM_FILTRO = ['/', '/votacoes', '/agenda', '/proposicoes'];

/** Na primeira carga, se a URL (de uma tela com filtro) não tem `casa` mas há escolha salva, aplica-a. */
export function useRestaurarCasa(): void {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  useEffect(() => {
    if (params.has('casa') || !ROTAS_COM_FILTRO.includes(pathname)) return;
    const salvo = lerSalvo();
    if (salvo === 'ambos') return;
    const p = new URLSearchParams(params);
    p.set('casa', salvo);
    setParams(p, { replace: true });
    // só na primeira carga: depois disso a URL manda
  }, []);
}
