export const OPCOES_PERIODO = [
  { dias: 7, rotulo: 'Últimos 7 dias' },
  { dias: 30, rotulo: 'Últimos 30 dias' },
  { dias: 90, rotulo: 'Últimos 90 dias' },
] as const;

export const PERIODO_PADRAO = 30;

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** Data local no formato da API (aaaa-mm-dd). */
export function paraIso(d: Date): string {
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

/** Intervalo dos últimos `dias` dias, terminando hoje. */
export function ultimosDias(
  dias: number,
  hoje: Date = new Date(),
): { inicio: string; fim: string } {
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias);
  return { inicio: paraIso(inicio), fim: paraIso(hoje) };
}

export function lerPeriodo(valor: string | null): number {
  const n = Number(valor);
  return OPCOES_PERIODO.some((o) => o.dias === n) ? n : PERIODO_PADRAO;
}
