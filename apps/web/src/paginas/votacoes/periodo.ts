/** Período da lista de votações: atalhos e conversões de data (AAAA-MM-DD, sem fuso). */
export const LIMITES = [10, 20, 50] as const;
export const LIMITE_PADRAO = 20;
export const DIAS_PADRAO = 7;

export const ATALHOS = [
  { dias: 7, rotulo: 'Últimos 7 dias' },
  { dias: 30, rotulo: 'Últimos 30 dias' },
  { dias: 90, rotulo: 'Últimos 90 dias' },
] as const;

const p = (n: number) => String(n).padStart(2, '0');

export function paraIso(d: Date): string {
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Início e fim de "últimos N dias" até hoje. */
export function ultimosDias(dias: number, hoje = new Date()): { inicio: string; fim: string } {
  const ini = new Date(hoje);
  ini.setDate(ini.getDate() - dias);
  return { inicio: paraIso(ini), fim: paraIso(hoje) };
}

/** Quantos dias o intervalo cobre (diferença entre datas), ou null se alguma for inválida. */
export function diasEntre(inicio: string, fim: string): number | null {
  const a = Date.parse(`${inicio}T00:00:00Z`);
  const b = Date.parse(`${fim}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86_400_000);
}
