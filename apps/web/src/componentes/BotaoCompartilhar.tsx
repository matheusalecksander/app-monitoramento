import { useEffect, useRef, useState } from 'react';
import { IconeCheck, IconeCompartilhar } from './Icones';

interface Props {
  /** Título do compartilhamento (padrão: título da página). */
  titulo?: string;
  /** Texto curto do compartilhamento. */
  texto?: string;
  /** Endereço; por padrão, a URL atual. */
  url?: string;
  className?: string;
}

async function copiar(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // cai no método antigo
  }
  try {
    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.setAttribute('readonly', '');
    campo.style.position = 'fixed';
    campo.style.opacity = '0';
    document.body.appendChild(campo);
    campo.select();
    const ok = document.execCommand('copy');
    campo.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Compartilhar: usa a Web Share API; sem ela (ou se falhar), copia o link e avisa "Link copiado". */
export function BotaoCompartilhar({ titulo, texto, url, className = '' }: Props) {
  const [aviso, setAviso] = useState<'copiado' | 'falhou' | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const mostrar = (a: 'copiado' | 'falhou') => {
    setAviso(a);
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setAviso(null), 3000);
  };

  async function aoClicar() {
    const link = url ?? window.location.href;
    const dados = { title: titulo ?? document.title, text: texto, url: link };
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(dados);
        return;
      } catch (erro) {
        if (erro instanceof DOMException && erro.name === 'AbortError') return; // a pessoa desistiu
      }
    }
    mostrar((await copiar(link)) ? 'copiado' : 'falhou');
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={aoClicar}
        className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border-forte bg-surface px-3 text-apoio font-semibold text-text hover:bg-primary-soft"
      >
        <IconeCompartilhar tamanho={18} />
        Compartilhar
      </button>
      <span role="status" aria-live="polite" className="text-apoio text-text-muted">
        {aviso === 'copiado' && (
          <span className="inline-flex items-center gap-1 font-semibold text-aprovada-fg">
            <IconeCheck tamanho={16} />
            Link copiado
          </span>
        )}
        {aviso === 'falhou' && 'Não foi possível copiar. Copie o endereço na barra do navegador.'}
      </span>
    </span>
  );
}
