import type { Casa } from '@/api';

export const NOME_CASA: Record<Casa, string> = {
  camara: 'Câmara dos Deputados',
  senado: 'Senado Federal',
};
export const NOME_CASA_CURTO: Record<Casa, string> = { camara: 'Câmara', senado: 'Senado' };

/** "Fonte: Câmara dos Deputados — Dados Abertos" */
export const FONTE_CASA: Record<Casa, string> = {
  camara: 'Câmara dos Deputados — Dados Abertos',
  senado: 'Senado Federal — Dados Abertos',
};

export const ehCasa = (v: unknown): v is Casa => v === 'camara' || v === 'senado';

/** Casas que de fato responderam: a consultada, ou as duas menos as que geraram aviso. */
export function casasQueResponderam(casa: Casa | undefined, avisos: { casa: Casa }[]): Casa[] {
  if (casa) return [casa];
  const falharam = new Set(avisos.map((a) => a.casa));
  return (['camara', 'senado'] as Casa[]).filter((c) => !falharam.has(c));
}
