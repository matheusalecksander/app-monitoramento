import type { ComponentType } from 'react';
import {
  IconeCheck,
  IconeOlhoRiscado,
  IconeProibido,
  IconeTraco,
  IconeUsuarioRiscado,
  IconeX,
  IconeAjuda,
} from './Icones';

interface Visual {
  texto: string;
  classe: string;
  Icone: ComponentType<{ tamanho?: number }>;
}

const SIM: Visual = { texto: 'Sim', classe: 'bg-voto-sim-bg text-voto-sim-fg', Icone: IconeCheck };
const NAO: Visual = { texto: 'Não', classe: 'bg-voto-nao-bg text-voto-nao-fg', Icone: IconeX };
const ABS: Visual = {
  texto: 'Abstenção',
  classe: 'bg-voto-abs-bg text-voto-abs-fg',
  Icone: IconeTraco,
};
const OBS: Visual = {
  texto: 'Obstrução',
  classe: 'bg-voto-obs-bg text-voto-obs-fg',
  Icone: IconeProibido,
};
const AUS: Visual = {
  texto: 'Ausente',
  classe: 'bg-voto-aus-bg text-voto-aus-fg',
  Icone: IconeUsuarioRiscado,
};
const VOTOU: Visual = {
  texto: 'Votou',
  classe: 'bg-voto-secreto-bg text-voto-secreto-fg',
  Icone: IconeOlhoRiscado,
};
const LIBEROU: Visual = {
  texto: 'Liberou',
  classe: 'bg-neutro-bg text-neutro-fg',
  Icone: IconeTraco,
};
const PRESIDENTE: Visual = {
  texto: 'Presidente da sessão (não vota)',
  classe: 'bg-neutro-bg text-neutro-fg',
  Icone: IconeTraco,
};

/** Valores como a API os traz (Câmara e siglas do Senado) -> aparência do selo. */
const POR_VOTO: Record<string, Visual> = {
  sim: SIM,
  não: NAO,
  nao: NAO,
  abstenção: ABS,
  abstencao: ABS,
  obstrução: OBS,
  obstrucao: OBS,
  ob: OBS,
  'p-od': OBS,
  ausente: AUS,
  ap: AUS,
  mis: AUS,
  ncom: AUS,
  nr: AUS,
  aus: AUS,
  votou: VOTOU,
  vo: VOTOU,
  liberou: LIBEROU,
  liberado: LIBEROU,
  'artigo 17': PRESIDENTE,
  presidente: PRESIDENTE,
  pr: PRESIDENTE,
  ps: PRESIDENTE,
};

/** Votos desconhecidos aparecem como vieram, num selo neutro (a explicação fica no `title`). */
export function visualDoVoto(voto: string): Visual {
  return (
    POR_VOTO[voto.trim().toLowerCase()] ?? {
      texto: voto.trim() || 'Sem registro',
      classe: 'bg-neutro-bg text-neutro-fg',
      Icone: IconeAjuda,
    }
  );
}

interface Props {
  voto: string;
  /** `votoExplicado` da API: vira dica ao passar o mouse e leitura de apoio. */
  explicacao?: string | null;
}

/** Voto de um parlamentar. Sempre ícone + texto, nunca só cor. */
export function SeloVoto({ voto, explicacao }: Props) {
  const { texto, classe, Icone } = visualDoVoto(voto);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-legenda ${classe}`}
      title={explicacao ?? undefined}
    >
      <Icone tamanho={14} />
      {texto}
    </span>
  );
}
