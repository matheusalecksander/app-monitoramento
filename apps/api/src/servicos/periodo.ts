import { parametroInvalido } from '../http/erro-api.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 86_400_000;

/** Período máximo aceito nas consultas, em dias (inclusive). */
export const MAX_DIAS_PERIODO = 365;

export function dataValida(s: string): boolean {
  if (!ISO.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Data de hoje (AAAA-MM-DD) no horário de Brasília. */
export function hoje(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora);
}

export function somarDias(iso: string, dias: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10);
}

export function diasEntre(inicio: string, fim: string): number {
  return Math.round((Date.parse(`${fim}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) / DIA_MS);
}

export interface Periodo {
  inicio: string;
  fim: string;
}

export interface OpcoesPeriodo {
  /** Tamanho do período padrão, em dias. */
  padraoDias: number;
  /** `passado`: termina hoje. `futuro`: começa hoje. */
  direcao: 'passado' | 'futuro';
  /** Limite do período para esta consulta (padrão: 1 ano). */
  maxDias?: number;
  hoje: string;
}

/** Completa o período com os padrões e valida ordem e tamanho. */
export function resolverPeriodo(
  entrada: { inicio?: string; fim?: string },
  o: OpcoesPeriodo,
): Periodo {
  let { inicio, fim } = entrada;
  if (o.direcao === 'passado') {
    fim ??= inicio && inicio > o.hoje ? inicio : o.hoje;
    inicio ??= somarDias(fim, -o.padraoDias);
  } else {
    inicio ??= fim && fim < o.hoje ? fim : o.hoje;
    fim ??= somarDias(inicio, o.padraoDias);
  }
  if (inicio > fim) {
    throw parametroInvalido('A data inicial ("inicio") não pode ser depois da data final ("fim").');
  }
  const max = o.maxDias ?? MAX_DIAS_PERIODO;
  if (diasEntre(inicio, fim) > max) {
    throw parametroInvalido(
      `O período consultado pode ter no máximo ${max} dias. Reduza o intervalo entre "inicio" e "fim".`,
    );
  }
  return { inicio, fim };
}
