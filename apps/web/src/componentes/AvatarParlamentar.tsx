import { useState } from 'react';
import { iniciais } from '@/util/formatar';

interface Props {
  nome: string;
  fotoUrl?: string | null;
  /** Lado em px (padrão 48). */
  tamanho?: number;
}

/** Foto do parlamentar ("Foto de [nome]"); sem foto ou se ela falhar, mostra as iniciais. */
export function AvatarParlamentar({ nome, fotoUrl, tamanho = 48 }: Props) {
  const [falhou, setFalhou] = useState(false);
  const estilo = { width: tamanho, height: tamanho };
  if (!fotoUrl || falhou) {
    return (
      <span
        role="img"
        aria-label={`Iniciais de ${nome}`}
        style={estilo}
        className="inline-flex shrink-0 items-center justify-center rounded-pill bg-primary-soft text-apoio font-semibold text-primary"
      >
        {iniciais(nome)}
      </span>
    );
  }
  return (
    <img
      src={fotoUrl}
      alt={`Foto de ${nome}`}
      style={estilo}
      loading="lazy"
      onError={() => setFalhou(true)}
      className="shrink-0 rounded-pill bg-neutro-bg object-cover object-top"
    />
  );
}
