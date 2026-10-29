/** Período do perfil do parlamentar: atalhos de 30 e 90 dias ou intervalo próprio, guardados na URL. */
import type { Casa } from '@/api';

export const DIAS_PADRAO = 30;
/** Limite da API para o intervalo personalizado. */
export const MAX_DIAS_PERSONALIZADO = 365;
/** Na Câmara, a lista de votos aceita no máximo 90 dias (a API devolve 400 acima disso). */
export const MAX_DIAS_VOTOS_CAMARA = 90;

const DIA_MS = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export type PeriodoEscolhido =
  | { modo: 'atalho'; dias: 30 | 90; inicio: string; fim: string }
  | { modo: 'personalizado'; inicio: string; fim: string };

/** Hoje (AAAA-MM-DD) no horário de Brasília. */
export function hojeEmBrasilia(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora);
}

export function somarDias(iso: string, dias: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10);
}

export function diasEntre(inicio: string, fim: string): number {
  return Math.round((Date.parse(`${fim}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) / DIA_MS);
}

export function dataValida(s: string | null | undefined): s is string {
  if (!s || !ISO.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Lê `?dias=` (30 ou 90) ou `?inicio=&fim=`; qualquer outra coisa cai no padrão de 30 dias. */
export function lerPeriodo(params: URLSearchParams, hoje: string): PeriodoEscolhido {
  const inicio = params.get('inicio');
  const fim = params.get('fim');
  if (dataValida(inicio) && dataValida(fim) && inicio <= fim) {
    return { modo: 'personalizado', inicio, fim };
  }
  const dias = params.get('dias') === '90' ? 90 : 30;
  return { modo: 'atalho', dias, inicio: somarDias(hoje, -dias), fim: hoje };
}

/** Mensagem de erro de um intervalo digitado, ou null se estiver bom. */
export function validarIntervalo(inicio: string, fim: string, maxDias: number): string | null {
  if (!dataValida(inicio) || !dataValida(fim)) return 'Preencha as duas datas.';
  if (inicio > fim) return 'A data inicial não pode ser depois da data final.';
  if (diasEntre(inicio, fim) > maxDias) return `O período pode ter no máximo ${maxDias} dias.`;
  return null;
}

export function limiteDeVotos(casa: Casa): number {
  return casa === 'camara' ? MAX_DIAS_VOTOS_CAMARA : MAX_DIAS_PERSONALIZADO;
}
