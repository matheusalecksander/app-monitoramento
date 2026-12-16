# Monitor do Congresso

Aplicação web para acompanhar a Câmara dos Deputados e o Senado Federal. A especificação está em
[`docs/PRD.md`](docs/PRD.md).

## Como rodar

Requisitos: Node 22+ (testado no 24) e pnpm 11.

```bash
pnpm install
cp .env.example .env   # opcional; há valores padrão
pnpm dev               # API em http://localhost:3333 e web em http://localhost:5173
```

Outros scripts (na raiz): `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format`.
O gate de qualidade é `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` (tudo junto: `pnpm check`).
O `typecheck` cobre `src` e `test` de cada app. O CI (`.github/workflows/ci.yml`) roda o `pnpm check` em todo PR e na `main`.

Em produção, a própria API serve o build do front (`apps/web/dist`) no mesmo serviço e domínio; `/api` segue
sendo a API.

Em desenvolvimento, o Vite encaminha `/api` para a API (`PORT`). Deixe `VITE_API_URL` vazio nesse caso;
preencha só se a API estiver em outro endereço.

### Variáveis de ambiente (`.env`)

| Variável              | Padrão  | Descrição                                                                                                                                             |
| --------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                | 3333    | Porta da API                                                                                                                                          |
| `CACHE_TTL_LISTAS`    | 600     | TTL do cache de listas, em segundos (10 min)                                                                                                          |
| `CACHE_TTL_PERFIS`    | 3600    | TTL de perfis e detalhes (1 h)                                                                                                                        |
| `CACHE_TTL_HISTORICO` | 86400   | TTL de dados históricos (24 h)                                                                                                                        |
| `CACHE_MAX_MB`        | 64      | Teto TOTAL de memória do cache de respostas, em MB; dividido igualmente entre Câmara e Senado (32 MB cada)                                            |
| `RATE_LIMIT_MAX`      | 120     | Máximo de requisições por IP na janela do rate limit                                                                                                  |
| `RATE_LIMIT_JANELA`   | 60      | Janela do rate limit, em segundos                                                                                                                     |
| `TRUST_PROXY_HOPS`    | 1       | Proxies confiáveis na frente da API (use 2 no Railway); o IP do usuário, usado no rate limit, é lido a essa distância no fim do `X-Forwarded-For`     |
| `USER_AGENT`          | (vazio) | User-Agent das APIs externas (opcional; padrão `MonitorDoCongresso/0.1 (+https://github.com/matheusalecksander/app-monitoramento)`)                   |
| `WEB_DIST`            | (vazio) | Pasta do build do front servida pela API; padrão `apps/web/dist` (relativo = a partir do cwd). Sem a pasta ou sem `index.html`, a API serve só `/api` |
| `VITE_API_URL`        | (vazio) | URL base da API usada pelo front                                                                                                                      |

## Estrutura

```
apps/
  api/   Fastify + TypeScript (BFF)
    src/dominio/tipos.ts     tipos de domínio compartilhados (PRD seção 5)
    src/http/                cliente HTTP genérico (retry, timeout, concorrência, cache), ErroFonte
    src/clients/camara/      cliente da Câmara, DTOs e normalizadores
    src/clients/senado/      cliente do Senado (transporte injetado), DTOs, normalizadores, presença;
                             http.ts liga o transporte ao ClienteHttp (criarClienteSenadoHttp)
    src/app.ts               app Fastify (CORS, rate limit, tratamento de erros, registro das rotas e,
                             se houver build do front, arquivos estáticos + fallback de SPA)
    src/rotas/               uma rota por recurso (parlamentares, votacoes, agenda, proposicoes) + validação Zod
    src/servicos/            junção das Casas, enriquecimento e presença da Câmara (testáveis, clientes injetados)
    test/                    testes Vitest; test/fixtures com respostas reais enxutas; test/rotas usa fastify.inject
  web/   React + Vite + Tailwind + React Router + TanStack Query: Início, Parlamentar, Votações (lista e
         detalhe), Agenda, Proposições (lista e detalhe) e Glossário. Guia em apps/web/README.md
```

## Deploy (Railway)

O deploy é uma imagem Docker só, com a API servindo o front. O Railway builda o `Dockerfile` a cada push no
`main` (config em `railway.json`, com healthcheck em `/api/health`); o deploy não espera o CI.

1. No Railway: **New Project → Deploy from GitHub repo** e escolha este repositório.
   Se ele criar um serviço para o front, apague-o: a API já serve o site.
2. Variáveis: defina `TRUST_PROXY_HOPS=2`. Sem isso, o rate limit conta os proxies do Railway em vez dos
   visitantes. `PORT` é injetada pelo Railway. Ajuste, se quiser, `CACHE_MAX_MB` ao limite de memória do
   plano e `RATE_LIMIT_*` (veja a tabela acima).
3. Em **Settings → Networking**, gere um domínio público (ou ligue um domínio próprio) e faça um novo deploy:
   o endereço da imagem da prévia de link é gravado no build.

Para testar a imagem localmente:

```bash
docker build -t monitor-congresso .
docker run --rm -p 3333:8080 -e PORT=8080 monitor-congresso   # http://localhost:3333
```

Se o rate limit parecer tratar todos os usuários como um só (ou o IP nos logs não for o de quem acessa), o
número de proxies na frente da API mudou: ajuste `TRUST_PROXY_HOPS`.

## Documentação

- [`docs/PRD.md`](docs/PRD.md): especificação do produto.
- [`docs/PRD-agente.md`](docs/PRD-agente.md): especificação do agente de perguntas (em desenvolvimento).
- [`docs/api.md`](docs/api.md): rotas do BFF, erros, falha parcial (`avisos`) e decisões das rotas.
- [`docs/fontes.md`](docs/fontes.md): clientes da Câmara e do Senado e divergências entre o PRD e as APIs reais.
- [`docs/medicoes.md`](docs/medicoes.md): tempos de resposta medidos contra as APIs reais.
- [`docs/design.md`](docs/design.md): design das telas.
- [`apps/web/README.md`](apps/web/README.md): guia do front.

## Pendências

- `/api/proposicoes` tem `limite`, mas sem paginação: a Câmara ainda é lida inteira (só a resposta é cortada).
- Presença da Câmara não desconta licenças nem afastamentos.
