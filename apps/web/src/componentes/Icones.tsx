import type { SVGProps } from 'react';

/** Ícones de traço (24x24, herdam a cor do texto). Sempre decorativos: o sentido vai no texto ao lado. */
type Props = SVGProps<SVGSVGElement> & { tamanho?: number };

function Base({ tamanho = 16, children, ...resto }: Props) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
      {...resto}
    >
      {children}
    </svg>
  );
}

export const IconeCheck = (p: Props) => (
  <Base {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Base>
);
export const IconeX = (p: Props) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Base>
);
export const IconeTraco = (p: Props) => (
  <Base {...p}>
    <path d="M6 12h12" />
  </Base>
);
export const IconeProibido = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M5.6 5.6l12.8 12.8" />
  </Base>
);
export const IconeUsuarioRiscado = (p: Props) => (
  <Base {...p}>
    <circle cx="10" cy="8" r="3.5" />
    <path d="M3.5 20c0-3.6 2.9-6 6.5-6 1.3 0 2.4.3 3.4.9M3 3l18 18" />
  </Base>
);
export const IconeOlhoRiscado = (p: Props) => (
  <Base {...p}>
    <path d="M2 12s3.5-6.5 10-6.5c2 0 3.7.6 5.1 1.5M22 12s-3.5 6.5-10 6.5c-2 0-3.7-.6-5.1-1.5" />
    <circle cx="12" cy="12" r="2.7" />
    <path d="M3 3l18 18" />
  </Base>
);
export const IconeCirculoCheck = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.5l3 3 5-6" />
  </Base>
);
export const IconeCirculoX = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9 9l6 6M15 9l-6 6" />
  </Base>
);
export const IconeCirculoInterrogacao = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2M12 17h.01" />
  </Base>
);
export const IconeInfo = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Base>
);
export const IconeAlerta = (p: Props) => (
  <Base {...p}>
    <path d="M12 3.5l9.5 16.5h-19z" />
    <path d="M12 10v4.5M12 17.5h.01" />
  </Base>
);
export const IconeAjuda = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2M12 17h.01" />
  </Base>
);
export const IconePredio = (p: Props) => (
  <Base {...p}>
    <path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18" />
  </Base>
);
export const IconeCupula = (p: Props) => (
  <Base {...p}>
    <path d="M4 19h16M6 19v-5a6 6 0 0112 0v5M12 8V4" />
  </Base>
);
export const IconeCompartilhar = (p: Props) => (
  <Base {...p}>
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <circle cx="18" cy="18" r="2.5" />
    <path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6" />
  </Base>
);
export const IconeBusca = (p: Props) => (
  <Base {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </Base>
);
export const IconeCasa = (p: Props) => (
  <Base {...p}>
    <path d="M4 11l8-6.5 8 6.5M6 9.5V20h12V9.5" />
  </Base>
);
export const IconeUrna = (p: Props) => (
  <Base {...p}>
    <path d="M4 14h16v6H4zM8 14l-1-4h10l-1 4M12 3v7M9.5 6.5L12 10l2.5-3.5" />
  </Base>
);
export const IconeCalendario = (p: Props) => (
  <Base {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Base>
);
export const IconeDocumento = (p: Props) => (
  <Base {...p}>
    <path d="M7 3.5h7l4 4V20.5H7zM14 3.5v4h4M9.5 12h6M9.5 15.5h6" />
  </Base>
);
export const IconeLivro = (p: Props) => (
  <Base {...p}>
    <path d="M5 4.5h10a3 3 0 013 3V20H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h10" />
  </Base>
);
export const IconeSeta = (p: Props) => (
  <Base {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Base>
);
export const IconeRecarregar = (p: Props) => (
  <Base {...p}>
    <path d="M20 12a8 8 0 11-2.5-5.8M20 4v5h-5" />
  </Base>
);
export const IconeLua = (p: Props) => (
  <Base {...p}>
    <path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z" />
  </Base>
);
export const IconeSol = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
  </Base>
);
