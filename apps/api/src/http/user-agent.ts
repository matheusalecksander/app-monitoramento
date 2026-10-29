/** User-Agent enviado a todas as fontes. Troque o placeholder pela URL real do repositório. */
export const USER_AGENT_PADRAO = 'MonitorDoCongresso/0.1 (+https://github.com/PLACEHOLDER)';

/** Usa `USER_AGENT` do ambiente quando definido e não vazio. */
export function resolverUserAgent(env: NodeJS.ProcessEnv = process.env): string {
  const valor = env.USER_AGENT?.trim();
  return valor ? valor : USER_AGENT_PADRAO;
}
