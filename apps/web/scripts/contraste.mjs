// Confere por cálculo (WCAG 2.x, luminância relativa) os pares texto/fundo dos tokens do tema.
// Uso: node scripts/contraste.mjs  (sai com código 1 se algum par não atingir o mínimo)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Tokens de um tema. O escuro sobrescreve o claro, como no navegador. */
export function lerTokens(css, tema = 'claro') {
  const tokens = {};
  const trecho = tema === 'claro' ? css.split('/* tema escuro */')[0] : css;
  for (const m of trecho.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g))
    tokens[m[1]] = m[2];
  return tokens;
}

const canal = (c) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
export function luminancia(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}
export function razao(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// [texto/ícone, fundo, mínimo, descrição]
export const PARES = [
  ['text', 'bg', 4.5, 'texto sobre fundo da página'],
  ['text', 'surface', 4.5, 'texto sobre card'],
  ['text-muted', 'bg', 4.5, 'texto de apoio sobre fundo'],
  ['text-muted', 'surface', 4.5, 'texto de apoio sobre card'],
  ['primary', 'bg', 4.5, 'link/termo azul sobre fundo'],
  ['primary', 'surface', 4.5, 'link/termo azul sobre card'],
  ['primary', 'primary-soft', 4.5, 'azul sobre azul suave'],
  ['on-primary', 'primary', 4.5, 'botão primário'],
  ['border-forte', 'bg', 3, 'contorno de campo/botão/etiqueta sobre fundo'],
  ['border-forte', 'surface', 3, 'contorno de campo/botão/etiqueta sobre card'],
  ['text-muted', 'primary-soft', 4.5, 'texto de apoio sobre azul suave'],
  ['text', 'primary-soft', 4.5, 'texto sobre azul suave'],
  ['camara-fg', 'camara-bg', 4.5, 'chip Câmara'],
  ['senado-fg', 'senado-bg', 4.5, 'chip Senado'],
  ['aprovada-fg', 'aprovada-bg', 4.5, 'selo Aprovada'],
  ['rejeitada-fg', 'rejeitada-bg', 4.5, 'selo Rejeitada'],
  ['neutro-fg', 'neutro-bg', 4.5, 'selo neutro'],
  ['aviso-fg', 'aviso-bg', 4.5, 'aviso'],
  ['voto-sim-fg', 'voto-sim-bg', 4.5, 'selo Sim'],
  ['voto-nao-fg', 'voto-nao-bg', 4.5, 'selo Não'],
  ['voto-abs-fg', 'voto-abs-bg', 4.5, 'selo Abstenção'],
  ['voto-obs-fg', 'voto-obs-bg', 4.5, 'selo Obstrução'],
  ['voto-aus-fg', 'voto-aus-bg', 4.5, 'selo Ausente'],
  ['voto-secreto-fg', 'voto-secreto-bg', 4.5, 'selo Votou (secreta)'],
  ['voto-sim', 'surface', 3, 'barra do placar: Sim'],
  ['voto-nao', 'surface', 3, 'barra do placar: Não'],
  ['voto-abs', 'surface', 3, 'barra do placar: Abstenção'],
  ['voto-obs', 'surface', 3, 'barra do placar: Obstrução'],
  ['voto-aus', 'surface', 3, 'barra do placar: Outros/ausente'],
  ['aprovada-fg', 'surface', 4.5, 'texto Aprovada sobre card'],
  ['rejeitada-fg', 'surface', 4.5, 'texto Rejeitada sobre card'],
];

/** A faixa do topo usa sempre os tokens escuros. */
export const PARES_FAIXA = [
  ['text', 'faixa', 4.5, 'texto sobre a faixa'],
  ['text-muted', 'faixa', 4.5, 'texto de apoio sobre a faixa'],
  ['primary', 'faixa', 4.5, 'link/termo sobre a faixa'],
  ['border-forte', 'faixa', 3, 'contorno sobre a faixa'],
  ['voto-sim', 'faixa', 3, 'cadeira Sim'],
  ['voto-nao', 'faixa', 3, 'cadeira Não'],
  ['voto-abs', 'faixa', 3, 'cadeira Abstenção'],
  ['voto-obs', 'faixa', 3, 'cadeira Obstrução'],
  ['voto-aus', 'faixa', 3, 'cadeira Outros'],
];

export function conferir(tokens, pares = PARES) {
  return pares.map(([fg, bg, minimo, desc]) => {
    if (!tokens[fg] || !tokens[bg]) throw new Error(`Token ausente: ${fg} ou ${bg}`);
    const r = razao(tokens[fg], tokens[bg]);
    return { fg, bg, minimo, desc, razao: r, ok: r >= minimo };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const css = readFileSync(new URL('../src/tema.css', import.meta.url), 'utf8');
  const escuro = lerTokens(css, 'escuro');
  const res = [...conferir(lerTokens(css)), ...conferir(escuro, [...PARES, ...PARES_FAIXA])];
  for (const r of res) {
    console.log(
      `${r.ok ? 'ok   ' : 'FALHA'} ${r.razao.toFixed(2).padStart(5)}:1 (min ${r.minimo}) ${r.fg} / ${r.bg}  ${r.desc}`,
    );
  }
  process.exit(res.every((r) => r.ok) ? 0 : 1);
}
