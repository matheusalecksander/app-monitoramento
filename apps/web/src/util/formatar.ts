/** Formatação em pt-BR sem depender de fuso: datas da API são lidas como texto, não como instante. */
const RE_DATA = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/;

/** "2026-10-28" ou "2026-10-28T14:30" -> "28/10/2026". Texto vazio ou inválido -> "". */
export function formatarData(valor: string | null | undefined): string {
  const m = valor ? RE_DATA.exec(valor) : null;
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** "2026-10-28T14:30" -> "14h30" ("14h" quando os minutos são 00). Sem hora -> "". */
export function formatarHora(valor: string | null | undefined): string {
  const m = valor ? RE_DATA.exec(valor) : null;
  if (!m || m[4] === undefined) return '';
  return m[5] === '00' ? `${m[4]}h` : `${m[4]}h${m[5]}`;
}

export function formatarDataHora(valor: string | null | undefined): string {
  const d = formatarData(valor);
  const h = formatarHora(valor);
  return h ? `${d}, ${h}` : d;
}

const DIAS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

/** "2026-10-28" -> "quarta-feira, 28/10/2026". */
export function formatarDiaDaSemana(valor: string | null | undefined): string {
  const m = valor ? RE_DATA.exec(valor) : null;
  if (!m) return '';
  const dia = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay();
  return `${DIAS[dia]}, ${m[3]}/${m[2]}/${m[1]}`;
}

/** Instante (ms) -> "29/10/2026, 14h32", no horário local do navegador. */
export function formatarAtualizacao(instante: number | Date): string {
  const d = typeof instante === 'number' ? new Date(instante) : instante;
  const p = (n: number) => String(n).padStart(2, '0');
  const hora =
    d.getMinutes() === 0 ? `${p(d.getHours())}h` : `${p(d.getHours())}h${p(d.getMinutes())}`;
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}, ${hora}`;
}

export function iniciais(nome: string): string {
  const partes = nome
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 2 || /^[A-ZÀ-Ý]/.test(p));
  const pega = (s: string | undefined) => (s ? s.charAt(0).toUpperCase() : '');
  if (partes.length === 0) return pega(nome.trim());
  if (partes.length === 1) return pega(partes[0]);
  return pega(partes[0]) + pega(partes[partes.length - 1]);
}

export function plural(n: number, singular: string, pluralTexto: string): string {
  return `${n} ${n === 1 ? singular : pluralTexto}`;
}
