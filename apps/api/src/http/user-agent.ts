/** User-Agent enviado a todas as fontes; identifica o projeto pela URL do repositório. */
export const USER_AGENT_PADRAO =
  'MonitorDoCongresso/0.1 (+https://github.com/matheusalecksander/app-monitoramento)';

/** Usa `USER_AGENT` do ambiente quando definido e não vazio. */
export function resolverUserAgent(env: NodeJS.ProcessEnv = process.env): string {
  const valor = env.USER_AGENT?.trim();
  return valor ? valor : USER_AGENT_PADRAO;
}
