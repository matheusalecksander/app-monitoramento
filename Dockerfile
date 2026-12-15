# syntax=docker/dockerfile:1

# ---- build: instala deps, compila API e front ----
FROM node:24-slim AS build
WORKDIR /app

# pnpm na versão fixada em "packageManager" do package.json raiz
RUN corepack enable

# Primeiro só os manifests, para aproveitar o cache de camadas
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile

COPY . .
# Domínio do site (o Railway preenche), para a imagem da prévia de link ter endereço completo
ARG RAILWAY_PUBLIC_DOMAIN
RUN pnpm build

# Somente as dependências de produção da API (--legacy: o workspace não usa inject-workspace-packages)
RUN pnpm --filter @monitor/api --prod deploy --legacy /out/api

# ---- runtime: só o necessário para rodar ----
FROM node:24-slim AS runtime
ENV NODE_ENV=production \
    WEB_DIST=/app/web/dist
WORKDIR /app/api

COPY --from=build --chown=node:node /out/api/node_modules ./node_modules
COPY --from=build --chown=node:node /app/apps/api/package.json ./package.json
COPY --from=build --chown=node:node /app/apps/api/dist ./dist
COPY --from=build --chown=node:node /app/apps/web/dist /app/web/dist

USER node
EXPOSE 8080
CMD ["node", "dist/index.js"]
