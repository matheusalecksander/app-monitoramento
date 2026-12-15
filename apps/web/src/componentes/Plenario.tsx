import { memo, useMemo, useState, type MouseEvent, type PointerEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Placar, Voto } from '@/api';
import { plural } from '@/util/formatar';
import { AvatarParlamentar } from './AvatarParlamentar';
import { distribuirCadeiras } from './cadeiras';
import { SeloVoto, visualDoVoto } from './SeloVoto';

/** Da esquerda para a direita: os dois lados da disputa ficam nas pontas. */
const GRUPOS = ['sim', 'abs', 'obs', 'outros', 'ausente', 'nao'] as const;
type Grupo = (typeof GRUPOS)[number];

const COR: Record<Grupo, string> = {
  sim: 'fill-voto-sim',
  abs: 'fill-voto-abs',
  obs: 'fill-voto-obs',
  outros: 'fill-voto-aus',
  ausente: 'fill-text/15',
  nao: 'fill-voto-nao',
};
const GRUPO_DO_TEXTO: Record<string, Grupo> = {
  Sim: 'sim',
  Não: 'nao',
  Abstenção: 'abs',
  Obstrução: 'obs',
  Ausente: 'ausente',
};

interface Assento {
  id: string;
  grupo: Grupo;
  partido: string;
  voto?: Voto;
}

function assentosDosVotos(votos: Voto[]): Assento[] {
  return votos.map((voto) => ({
    id: voto.parlamentar.id,
    grupo: GRUPO_DO_TEXTO[visualDoVoto(voto.voto).texto] ?? 'outros',
    partido: voto.parlamentar.partido ?? 'Sem partido',
    voto,
  }));
}

function assentosDoPlacar(placar: Placar): Assento[] {
  const n: Partial<Record<Grupo, number>> = {
    sim: placar.sim,
    abs: placar.abstencao,
    outros: placar.outros,
    nao: placar.nao,
  };
  return GRUPOS.flatMap((grupo) =>
    Array.from({ length: n[grupo] ?? 0 }, (_, i) => ({ id: `${grupo}-${i}`, grupo, partido: '' })),
  );
}

export interface ResumoPartido {
  partido: string;
  total: number;
  sim: number;
  nao: number;
}

/** Partidos do mais favorável ao mais contrário (proporção de Sim entre Sim e Não). */
export function resumirPartidos(assentos: Pick<Assento, 'grupo' | 'partido'>[]): ResumoPartido[] {
  const mapa = new Map<string, ResumoPartido>();
  for (const a of assentos) {
    const r = mapa.get(a.partido) ?? { partido: a.partido, total: 0, sim: 0, nao: 0 };
    r.total++;
    if (a.grupo === 'sim') r.sim++;
    if (a.grupo === 'nao') r.nao++;
    mapa.set(a.partido, r);
  }
  const apoio = (r: ResumoPartido) => (r.sim + r.nao ? r.sim / (r.sim + r.nao) : 0.5);
  return [...mapa.values()].sort(
    (a, b) => apoio(b) - apoio(a) || b.total - a.total || a.partido.localeCompare(b.partido),
  );
}

type Ordem = 'voto' | 'partido';

/** Cadeira vista de cima: assento e encosto. Virada para o centro do plenário. */
const DESENHO =
  'M-.36-.4H.36Q.56-.4.56-.2V.5Q.56.78.28.78H-.28Q-.56.78-.56.5V-.2Q-.56-.4-.36-.4Z' +
  'M-.86.3V-.2Q-.86-.86 0-.86Q.86-.86.86-.2V.3H.68V-.18Q.68-.6 0-.6Q-.68-.6-.68-.18V.3Z';
const ESCALA = 1000;
const MARGEM = 75;
const LARGURA_LETRA = 0.02;

interface CadeirasProps {
  assentos: Assento[];
  partidos: ResumoPartido[];
  ordem: Ordem;
  partido: string | null;
}

const Cadeiras = memo(function Cadeiras({ assentos, partidos, ordem, partido }: CadeirasProps) {
  const total = assentos.length;
  const { cadeiras, raio } = useMemo(() => distribuirCadeiras(total), [total]);
  // O DOM fica na ordem dos dados; só a posição muda, para a cadeira deslizar ao reagrupar.
  const posicao = useMemo(() => {
    const lugarDoPartido = new Map(partidos.map((p, i) => [p.partido, i]));
    const peso = (a: Assento) =>
      (ordem === 'partido' ? lugarDoPartido.get(a.partido)! * GRUPOS.length : 0) +
      GRUPOS.indexOf(a.grupo);
    const ordenados = assentos
      .map((a, i) => ({ i, peso: peso(a) }))
      .sort((a, b) => a.peso - b.peso);
    const p = new Array<number>(assentos.length);
    ordenados.forEach((o, lugar) => (p[o.i] = lugar));
    return p;
  }, [assentos, partidos, ordem]);

  let inicio = 0;
  const rotulos = ordem === 'partido' ? partidos : [];
  return (
    <>
      {assentos.map((a, i) => {
        const lugar = posicao[i]!;
        const c = cadeiras[lugar]!;
        const giro = 90 - (c.angulo * 180) / Math.PI;
        return (
          <path
            key={a.id}
            d={DESENHO}
            data-i={i}
            className={`cadeira ${COR[a.grupo]} ${a.voto ? 'cursor-pointer hover:fill-text' : ''}`}
            style={{
              transform: `translate(${c.x * ESCALA}px, ${c.y * ESCALA}px) rotate(${giro}deg) scale(${raio * 1.2 * ESCALA})`,
              animationDelay: `${Math.round((lugar / total) * 800)}ms`,
              opacity: partido && a.partido !== partido ? 0.14 : undefined,
            }}
          />
        );
      })}
      {rotulos.map((p) => {
        const angulo = Math.PI * (1 - (inicio + p.total / 2) / total);
        inicio += p.total;
        const cabe = p.partido.length * LARGURA_LETRA < (Math.PI * p.total) / total;
        if (!cabe) return null;
        const r = ESCALA * (1 + raio) + 26;
        return (
          <text
            key={p.partido}
            textAnchor="middle"
            transform={`translate(${r * Math.cos(angulo)} ${-r * Math.sin(angulo)}) rotate(${90 - (angulo * 180) / Math.PI})`}
            className="fill-text-muted text-[26px] font-semibold max-md:hidden"
          >
            {p.partido}
          </text>
        );
      })}
    </>
  );
});

const classeMoldura = 'relative mx-auto w-full max-w-[min(100%,125vh)]';
const viewBox = `${-ESCALA - MARGEM} ${-ESCALA - MARGEM} ${2 * (ESCALA + MARGEM)} ${ESCALA + MARGEM + 40}`;

/** Cadeiras apagadas, enquanto a votação carrega ou quando não há nenhuma com placar. */
export function PlenarioVazio({ cadeiras }: { cadeiras: number }) {
  const assentos = useMemo(
    () =>
      Array.from({ length: cadeiras }, (_, i) => ({
        id: String(i),
        grupo: 'ausente' as const,
        partido: '',
      })),
    [cadeiras],
  );
  return (
    <div className={classeMoldura}>
      <svg viewBox={viewBox} aria-hidden="true" className="block w-full">
        <Cadeiras assentos={assentos} partidos={[]} ordem="voto" partido={null} />
      </svg>
    </div>
  );
}

function Totais({ titulo, sim, nao }: { titulo?: string; sim: number; nao: number }) {
  return (
    <div className="text-center">
      {titulo && (
        <p className="numero text-[clamp(0.6875rem,3cqw,1.5rem)] leading-tight">{titulo}</p>
      )}
      <dl className="flex items-end justify-center gap-[clamp(1rem,3.5cqw,2.5rem)]">
        <div>
          <dd className="numero text-[clamp(1.25rem,5.5cqw,3.75rem)] leading-none text-voto-sim">
            {sim}
          </dd>
          <dt className="mt-1 text-mini text-text-muted md:text-corpo">a favor</dt>
        </div>
        <div>
          <dd className="numero text-[clamp(1.25rem,5.5cqw,3.75rem)] leading-none text-voto-nao">
            {nao}
          </dd>
          <dt className="mt-1 text-mini text-text-muted md:text-corpo">contra</dt>
        </div>
      </dl>
    </div>
  );
}

const perfil = ({ parlamentar: p }: Voto) => `/parlamentar/${p.casa}/${encodeURIComponent(p.id)}`;

function Ficha({ voto }: { voto: Voto }) {
  const p = voto.parlamentar;
  return (
    <div className="flex items-center gap-3 md:flex-col md:gap-2 md:text-center">
      <AvatarParlamentar key={p.id} nome={p.nome} fotoUrl={p.fotoUrl} tamanho={72} />
      <div className="min-w-0">
        <Link to={perfil(voto)} className="font-semibold text-text underline md:text-xl">
          {p.nome}
        </Link>
        <p className="mb-1 text-apoio text-text-muted">
          {[p.partido, p.uf].filter(Boolean).join(', ')}
        </p>
        <SeloVoto voto={voto.voto} explicacao={voto.votoExplicado} />
      </div>
    </div>
  );
}

const classeOpcao = (ativo: boolean) =>
  `min-h-9 rounded-sm px-3 text-apoio font-semibold ${
    ativo ? 'bg-primary text-on-primary' : 'text-text hover:bg-primary-soft'
  }`;

interface Props {
  placar: Placar;
  /** Sem os votos (votação secreta), as cadeiras mostram só os totais. */
  votos?: Voto[];
  /** Mostra os controles de partido. */
  porPartido?: boolean;
}

/**
 * Plenário em semicírculo: uma cadeira por parlamentar, com o placar no vão do arco. Passar o mouse ou
 * tocar numa cadeira mostra quem votou; clicar com o mouse abre o perfil. Os lugares não são os reais.
 * O desenho é oculto para leitor de tela: o placar está em texto e a lista de votos traz os mesmos dados.
 */
export function PlenarioDaVotacao({ placar, votos, porPartido = false }: Props) {
  const navegar = useNavigate();
  const [ordem, setOrdem] = useState<Ordem>('voto');
  const [partido, setPartido] = useState<string | null>(null);
  const [ativo, setAtivo] = useState<number | null>(null);

  const temVotos = !!votos?.length;
  const assentos = useMemo(
    () => (votos?.length ? assentosDosVotos(votos) : assentosDoPlacar(placar)),
    [votos, placar],
  );
  const partidos = useMemo(() => resumirPartidos(assentos), [assentos]);
  const porTamanho = useMemo(() => [...partidos].sort((a, b) => b.total - a.total), [partidos]);

  const votoEm = (alvo: EventTarget) => {
    const i = (alvo as Element).getAttribute('data-i');
    return i === null ? null : Number(i);
  };
  const aoPassar = (e: PointerEvent) => {
    const i = votoEm(e.target);
    if (i !== null && temVotos) setAtivo(i);
  };
  const aoClicar = (e: MouseEvent) => {
    const i = votoEm(e.target);
    const voto = i === null ? undefined : assentos[i]?.voto;
    const tipo = (e.nativeEvent as globalThis.PointerEvent).pointerType;
    if (voto && tipo === 'mouse') navegar(perfil(voto));
  };

  const votoAtivo = ativo === null ? undefined : assentos[ativo]?.voto;
  const resumo = partidos.find((p) => p.partido === partido);

  return (
    <div className="space-y-5">
      <div
        className={classeMoldura}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setAtivo(null)}
      >
        <div className="@container relative">
          <svg
            viewBox={viewBox}
            aria-hidden="true"
            className="block w-full"
            onPointerOver={aoPassar}
            onClick={aoClicar}
          >
            <Cadeiras assentos={assentos} partidos={partidos} ordem={ordem} partido={partido} />
          </svg>
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-[3%] flex justify-center ${
              votoAtivo ? 'md:hidden' : ''
            }`}
          >
            {resumo ? (
              <Totais titulo={resumo.partido} sim={resumo.sim} nao={resumo.nao} />
            ) : (
              <Totais sim={placar.sim} nao={placar.nao} />
            )}
          </div>
        </div>
        {temVotos && (
          <div className="flex min-h-20 items-center justify-center max-md:mt-4 md:pointer-events-none md:absolute md:inset-x-0 md:bottom-[3%] md:[&_a]:pointer-events-auto">
            {votoAtivo ? (
              <Ficha voto={votoAtivo} />
            ) : (
              <p className="text-apoio text-text-muted md:hidden">
                Toque numa cadeira para ver quem votou.
              </p>
            )}
          </div>
        )}
      </div>

      {temVotos && porPartido && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span id="agrupar-cadeiras" className="text-apoio text-text-muted">
              Agrupar cadeiras por
            </span>
            <div
              role="group"
              aria-labelledby="agrupar-cadeiras"
              className="inline-flex gap-1 rounded-sm bg-bg p-1"
            >
              {(['voto', 'partido'] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={ordem === o}
                  onClick={() => setOrdem(o)}
                  className={classeOpcao(ordem === o)}
                >
                  {o === 'voto' ? 'Voto' : 'Partido'}
                </button>
              ))}
            </div>
          </div>
          <ul aria-label="Destacar um partido" className="flex flex-wrap justify-center gap-1">
            {porTamanho.map((p) => (
              <li key={p.partido}>
                <button
                  type="button"
                  aria-pressed={partido === p.partido}
                  aria-label={`${p.partido}: ${plural(p.total, 'parlamentar', 'parlamentares')}, ${p.sim} a favor, ${p.nao} contra`}
                  onClick={() => {
                    setAtivo(null);
                    setPartido((atual) => (atual === p.partido ? null : p.partido));
                  }}
                  className={classeOpcao(partido === p.partido)}
                >
                  {p.partido} <span className="font-normal">{p.total}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
