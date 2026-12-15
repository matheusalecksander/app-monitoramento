export interface Cadeira {
  x: number;
  y: number;
  /** Em radianos: π na ponta esquerda, 0 na direita. */
  angulo: number;
}

const RAIO_INTERNO = 0.46;

/**
 * Distribui `n` cadeiras em fileiras de um semicírculo de raio 1, da esquerda para a direita.
 * O número de fileiras é o que deixa a distância entre fileiras mais próxima da distância entre vizinhas.
 */
export function distribuirCadeiras(n: number): { cadeiras: Cadeira[]; raio: number } {
  if (n <= 0) return { cadeiras: [], raio: 0 };
  let melhor = { raios: [1], passo: Math.PI / n, folga: Infinity };
  for (let fileiras = 2; fileiras <= 16; fileiras++) {
    const entre = (1 - RAIO_INTERNO) / (fileiras - 1);
    const raios = Array.from({ length: fileiras }, (_, i) => RAIO_INTERNO + i * entre);
    const passo = (Math.PI * raios.reduce((s, r) => s + r, 0)) / n;
    const folga = Math.abs(passo - entre);
    if (folga < melhor.folga) melhor = { raios, passo: Math.min(passo, entre), folga };
  }

  const soma = melhor.raios.reduce((s, r) => s + r, 0);
  let acumulado = 0;
  let colocadas = 0;
  const comAngulo = melhor.raios.flatMap((r) => {
    acumulado += r;
    const ate = Math.round((n * acumulado) / soma);
    const naFileira = ate - colocadas;
    colocadas = ate;
    return Array.from({ length: naFileira }, (_, i) => {
      const angulo = naFileira === 1 ? Math.PI / 2 : Math.PI * (1 - i / (naFileira - 1));
      return { angulo, r, x: r * Math.cos(angulo), y: -r * Math.sin(angulo) };
    });
  });
  comAngulo.sort((a, b) => b.angulo - a.angulo || a.r - b.r);
  return {
    cadeiras: comAngulo.map(({ x, y, angulo }) => ({ x, y, angulo })),
    raio: melhor.passo * 0.39,
  };
}
