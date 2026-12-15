import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd() + '/../..', '');
  const alvo = `http://localhost:${env.PORT || 3333}`;
  // A prévia de link exige endereço completo na imagem; o domínio só existe no build do Railway.
  const urlDoSite = env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : '';
  return {
    envDir: '../..',
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'url-do-site',
        transformIndexHtml: (html: string) => html.replaceAll('%URL_DO_SITE%', urlDoSite),
      },
    ],
    server: { port: 5173, proxy: { '/api': alvo } },
    test: {
      environment: 'jsdom',
      setupFiles: ['./test/setup.ts'],
      css: false,
    },
  };
});
