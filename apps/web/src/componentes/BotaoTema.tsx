import { useState } from 'react';
import { IconeLua, IconeSol } from './Icones';

/** Alterna claro/escuro. O tema inicial é aplicado em `index.html`: escolha salva ou o do sistema. */
export function BotaoTema() {
  const [escuro, setEscuro] = useState(() => document.documentElement.dataset.tema === 'escuro');

  function alternar() {
    const tema = escuro ? 'claro' : 'escuro';
    document.documentElement.dataset.tema = tema;
    try {
      window.localStorage.setItem('monitor.tema', tema);
    } catch {
      // armazenamento bloqueado: vale só até recarregar
    }
    setEscuro(!escuro);
  }

  const rotulo = escuro ? 'Usar tema claro' : 'Usar tema escuro';
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={rotulo}
      title={rotulo}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm text-text hover:bg-primary-soft"
    >
      {escuro ? <IconeSol tamanho={20} /> : <IconeLua tamanho={20} />}
    </button>
  );
}
