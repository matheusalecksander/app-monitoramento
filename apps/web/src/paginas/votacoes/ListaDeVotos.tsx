import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { TipoVotacao, Voto } from '@/api';
import { AvatarParlamentar } from '@/componentes/AvatarParlamentar';
import { Botao } from '@/componentes/Botao';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { SeloVoto, visualDoVoto } from '@/componentes/SeloVoto';
import { plural } from '@/util/formatar';

const POR_PAGINA = 50;
const campo = 'min-h-11 rounded-sm border border-border-forte bg-surface px-3 text-corpo text-text';

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const unicos = (xs: (string | null | undefined)[]) =>
  [...new Set(xs.filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

interface Props {
  votos: Voto[];
  tipo: TipoVotacao;
}

/**
 * Votos de cada parlamentar, em lista (funciona igual no celular e no computador), filtrável por
 * nome, partido, UF e voto. Na votação secreta não há filtro por voto: todos "Votaram".
 */
export function ListaDeVotos({ votos, tipo }: Props) {
  const id = useId();
  const [busca, setBusca] = useState('');
  const [partido, setPartido] = useState('');
  const [uf, setUf] = useState('');
  const [voto, setVoto] = useState('');
  const [visiveis, setVisiveis] = useState(POR_PAGINA);

  const partidos = useMemo(() => unicos(votos.map((v) => v.parlamentar.partido)), [votos]);
  const ufs = useMemo(() => unicos(votos.map((v) => v.parlamentar.uf)), [votos]);
  const tiposDeVoto = useMemo(() => unicos(votos.map((v) => visualDoVoto(v.voto).texto)), [votos]);

  const filtrados = useMemo(() => {
    const q = semAcento(busca.trim());
    return votos.filter(
      (v) =>
        (!q || semAcento(v.parlamentar.nome).includes(q)) &&
        (!partido || v.parlamentar.partido === partido) &&
        (!uf || v.parlamentar.uf === uf) &&
        (!voto || visualDoVoto(v.voto).texto === voto),
    );
  }, [votos, busca, partido, uf, voto]);

  const filtrando = !!(busca || partido || uf || voto);
  const limpar = () => {
    setBusca('');
    setPartido('');
    setUf('');
    setVoto('');
    setVisiveis(POR_PAGINA);
  };
  const aoFiltrar = (fn: () => void) => {
    fn();
    setVisiveis(POR_PAGINA);
  };

  return (
    <div className="space-y-3">
      <div role="search" aria-label="Filtrar votos" className="flex flex-wrap items-end gap-3">
        <label htmlFor={`${id}-busca`} className="flex min-w-48 flex-1 flex-col gap-1 text-apoio">
          Buscar por nome
          <input
            id={`${id}-busca`}
            type="search"
            value={busca}
            onChange={(e) => aoFiltrar(() => setBusca(e.target.value))}
            className={campo}
          />
        </label>
        <label className="flex flex-col gap-1 text-apoio">
          Partido
          <select
            value={partido}
            onChange={(e) => aoFiltrar(() => setPartido(e.target.value))}
            className={campo}
          >
            <option value="">Todos</option>
            {partidos.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-apoio">
          UF
          <select
            value={uf}
            onChange={(e) => aoFiltrar(() => setUf(e.target.value))}
            className={campo}
          >
            <option value="">Todas</option>
            {ufs.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        {tipo === 'nominal' && (
          <label className="flex flex-col gap-1 text-apoio">
            Voto
            <select
              value={voto}
              onChange={(e) => aoFiltrar(() => setVoto(e.target.value))}
              className={campo}
            >
              <option value="">Todos</option>
              {tiposDeVoto.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        )}
        {filtrando && (
          <Botao variante="secundario" onClick={limpar}>
            Limpar filtros
          </Botao>
        )}
      </div>

      <p role="status" aria-live="polite" className="text-apoio text-text-muted">
        Mostrando {filtrados.length} de {plural(votos.length, 'registro', 'registros')}
      </p>

      {filtrados.length === 0 ? (
        <EstadoVazio titulo="Nenhum parlamentar com esses filtros">
          Tente tirar algum filtro ou buscar outro nome.
        </EstadoVazio>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border bg-surface">
          {filtrados.slice(0, visiveis).map((v) => {
            const p = v.parlamentar;
            return (
              <li
                key={`${p.casa}-${p.id}`}
                className="flex flex-wrap items-center gap-3 p-3 md:flex-nowrap"
              >
                <AvatarParlamentar nome={p.nome} fotoUrl={p.fotoUrl} tamanho={40} />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/parlamentar/${p.casa}/${encodeURIComponent(p.id)}`}
                    className="font-semibold text-primary underline"
                  >
                    {p.nome}
                  </Link>
                  <p className="text-apoio text-text-muted">
                    {[p.partido, p.uf].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <SeloVoto voto={v.voto} explicacao={v.votoExplicado} />
              </li>
            );
          })}
        </ul>
      )}

      {filtrados.length > visiveis && (
        <Botao variante="secundario" onClick={() => setVisiveis((n) => n + POR_PAGINA)}>
          Mostrar mais ({filtrados.length - visiveis} restantes)
        </Botao>
      )}
    </div>
  );
}
