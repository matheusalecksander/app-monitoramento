import type { Evento } from '@/api';

/** Datas da agenda como texto "AAAA-MM-DD" (sem fuso): a aritmética roda em UTC só para somar dias. */
const RE_ISO = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 86_400_000;

export interface Periodo {
  inicio: string;
  fim: string;
}

const paraMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const deMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function somarDias(iso: string, dias: number): string {
  return deMs(paraMs(iso) + dias * DIA_MS);
}

/** "Hoje" no calendário do navegador, como AAAA-MM-DD. */
export function hojeIso(agora: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`;
}

/** Padrão: de hoje até mais 7 dias. */
export function periodoPadrao(): Periodo {
  const hoje = hojeIso();
  return { inicio: hoje, fim: somarDias(hoje, 7) };
}

const dataValida = (v: string | null): v is string =>
  !!v && RE_ISO.test(v) && !Number.isNaN(paraMs(v)) && deMs(paraMs(v)) === v;

/** Lê `?inicio=&fim=`; valores ausentes ou inválidos caem no padrão. `padrao` é true sem os dois na URL. */
export function lerPeriodo(
  inicio: string | null,
  fim: string | null,
): Periodo & { padrao: boolean } {
  const base = periodoPadrao();
  if (dataValida(inicio) && dataValida(fim) && inicio <= fim) {
    return { inicio, fim, padrao: false };
  }
  if (dataValida(inicio) && !dataValida(fim)) {
    return { inicio, fim: somarDias(inicio, 7), padrao: false };
  }
  return { ...base, padrao: true };
}

/** Desloca o período por semanas inteiras (negativo = anterior). */
export function deslocarSemanas(p: Periodo, semanas: number): Periodo {
  return { inicio: somarDias(p.inicio, semanas * 7), fim: somarDias(p.fim, semanas * 7) };
}

/** Todos os dias de `inicio` a `fim`, inclusive. */
export function diasDoPeriodo(p: Periodo): string[] {
  const dias: string[] = [];
  for (let d = p.inicio; d <= p.fim && dias.length < 400; d = somarDias(d, 1)) dias.push(d);
  return dias;
}

export interface GrupoDia {
  /** AAAA-MM-DD, ou "" para eventos sem data. */
  dia: string;
  eventos: Evento[];
}

/** Agrupa por dia (ordenado por horário). Dias do período sem evento entram vazios; eventos sem data vão ao fim. */
export function agruparPorDia(eventos: Evento[], p: Periodo, incluirVazios: boolean): GrupoDia[] {
  const mapa = new Map<string, Evento[]>();
  for (const e of eventos) {
    const dia = e.inicio && RE_ISO.test(e.inicio.slice(0, 10)) ? e.inicio.slice(0, 10) : '';
    mapa.set(dia, [...(mapa.get(dia) ?? []), e]);
  }
  const dias = new Set<string>(mapa.keys());
  if (incluirVazios) diasDoPeriodo(p).forEach((d) => dias.add(d));
  return [...dias]
    .sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
    .map((dia) => ({
      dia,
      eventos: (mapa.get(dia) ?? []).sort((a, b) => (a.inicio ?? '').localeCompare(b.inicio ?? '')),
    }));
}
