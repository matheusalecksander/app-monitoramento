import { criarApp } from './app.js';
import { lerConfig } from './config.js';

// Carrega o .env da raiz do monorepo, se existir.
try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch {
  // sem .env: usa variáveis do ambiente e valores padrão
}

const config = lerConfig();
const app = await criarApp({ logger: true });

try {
  await app.listen({ port: config.port, host: '0.0.0.0' });
} catch (erro) {
  app.log.error(erro);
  process.exit(1);
}
