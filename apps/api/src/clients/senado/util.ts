/** Utilitários puros usados pelos normalizadores do Senado. */

/** Normaliza lista que pode vir como array, objeto único, null ou ausente. */
export function toArray<T>(v: T | readonly T[] | null | undefined): T[] {
  if (v === null || v === undefined) return [];
  return Array.isArray(v) ? [...(v as readonly T[])] : [v as T];
}

export function texto(v: string | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  const t = String(v).replace(/\s+/g, ' ').trim();
  return t ? t : null;
}

export function numero(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Converte datas do Senado para `AAAA-MM-DD`. Aceita `AAAAMMDD`,
 * `AAAA-MM-DD`, `AAAA-MM-DDTHH:mm...`, `AAAA-MM-DD HH:mm:ss` e `DD/MM/AAAA`.
 * Devolve null se não reconhecer.
 */
export function normalizarData(v: string | null | undefined): string | null {
  const s = texto(v);
  if (!s) return null;
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{4})(\d{2})(\d{2})$/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null;
}

/** `AAAA-MM-DD` -> `AAAAMMDD` (formato que alguns caminhos do Senado exigem). */
export function dataCompacta(iso: string): string {
  return iso.replace(/-/g, '');
}

/** Se o texto está todo em maiúsculas, devolve em formato de frase ("AGUARDANDO DESPACHO" -> "Aguardando despacho"). */
export function emFrase(v: string | null | undefined): string | null {
  const t = texto(v);
  if (!t) return null;
  if (t !== t.toUpperCase() || t === t.toLowerCase()) return t;
  const baixo = t.toLowerCase();
  return baixo.charAt(0).toUpperCase() + baixo.slice(1);
}

export function semAcento(v: string): string {
  return v
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Monta um caminho com query string, ignorando valores vazios. */
export function montarCaminho(
  caminho: string,
  query: Record<string, string | number | null | undefined> = {},
): string {
  const partes = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return partes.length ? `${caminho}?${partes.join('&')}` : caminho;
}

/** Soma `dias` a uma data `AAAA-MM-DD` (UTC, sem efeito de fuso). */
export function somarDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function diasEntre(inicio: string, fim: string): number {
  return Math.round(
    (new Date(`${fim}T00:00:00Z`).getTime() - new Date(`${inicio}T00:00:00Z`).getTime()) /
      86_400_000,
  );
}
