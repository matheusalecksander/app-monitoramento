# Monitor do Congresso

Aplicação web para acompanhar a Câmara dos Deputados e o Senado Federal. A especificação está em
[`docs/PRD.md`](docs/PRD.md).

## Como rodar

Requisitos: Node 20+ (testado no 24) e pnpm 11.

```bash
pnpm install
cp .env.example .env   # opcional; há valores padrão
pnpm dev               # API em http://localhost:3333 e web em http://localhost:5173
```

Outros scripts (na raiz): `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format`.
O gate de qualidade é `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` (tudo junto: `pnpm check`).
O `typecheck` cobre `src` e `test` de cada app.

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
| `TRUST_PROXY_HOPS`    | 1       | Proxies confiáveis na frente da API (1 = o do Railway); o IP do usuário, usado no rate limit, é lido a essa distância no fim do `X-Forwarded-For`     |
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
`main` (config em `railway.json`, com healthcheck em `/api/health`); não há CI.

1. No Railway: **New Project → Deploy from GitHub repo** e escolha este repositório.
2. Variáveis: nenhuma é obrigatória (`PORT` é injetada pelo Railway). Ajuste, se quiser, `CACHE_MAX_MB` ao
   limite de memória do plano, `RATE_LIMIT_*` e `TRUST_PROXY_HOPS` (veja a tabela acima).
3. Em **Settings → Networking**, gere um domínio público (ou ligue um domínio próprio).

Para testar a imagem localmente:

```bash
docker build -t monitor-congresso .
docker run --rm -p 3333:8080 -e PORT=8080 monitor-congresso   # http://localhost:3333
```

Se o rate limit parecer tratar todos os usuários como um só (ou o IP nos logs não for o de quem acessa), o
número de proxies na frente da API mudou: ajuste `TRUST_PROXY_HOPS`.

## API do BFF (`/api`)

Respostas em JSON camelCase. Em toda rota de lista, `casa` (`camara` | `senado`) é opcional: sem ela, as duas
Casas são consultadas e os resultados são juntados. Exemplos (API em `localhost:3333`):

| Rota                                                       | Resposta                                                                                      |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `GET /api/parlamentares?casa=&nome=&uf=&partido=`          | `{ itens: Parlamentar[], avisos }`, por nome                                                  |
| `GET /api/parlamentares/:casa/:id`                         | `Parlamentar` com `detalhes`                                                                  |
| `GET /api/parlamentares/:casa/:id/presenca?inicio=&fim=`   | `{ casa, periodo, sessoesNoPeriodo, presencas, ausencias, percentual, eventos, metodologia }` |
| `GET /api/parlamentares/:casa/:id/votos?inicio=&fim=`      | `{ casa, periodo, votacoesNoPeriodo, itens: [{ votacao, voto }], avisos }`                    |
| `GET /api/votacoes?casa=&inicio=&fim=&limite=`             | `{ itens: Votacao[], avisos }`, mais recente primeiro                                         |
| `GET /api/votacoes/:casa/:id`                              | `Votacao` + `tipoVotacao`, `mensagem`, `votos` (com `votoExplicado`), `orientacoes`, `placar` |
| `GET /api/agenda?casa=&inicio=&fim=`                       | `{ itens: Evento[] (com pauta), avisos }`, por data                                           |
| `GET /api/proposicoes?casa=&inicio=&fim=&tipo=&q=&limite=` | `{ itens: ProposicaoResumo[], avisos }`                                                       |
| `GET /api/proposicoes/:casa/:id`                           | `Proposicao`: autores, tramitação, `urlTextoIntegral` e `resumo` (só dados oficiais, sem IA)  |
| `GET /api/health`                                          | `{ status: 'ok' }`                                                                            |

```bash
curl 'localhost:3333/api/parlamentares?nome=Nikolas'
curl 'localhost:3333/api/parlamentares/camara/209787'
curl 'localhost:3333/api/parlamentares/camara/209787/presenca?inicio=2026-10-01&fim=2026-10-29'
curl 'localhost:3333/api/parlamentares/senado/6335/votos'
curl 'localhost:3333/api/votacoes?limite=10'
curl 'localhost:3333/api/votacoes/camara/2236186-60'      # nominal; no Senado o id é 591273-7108
curl 'localhost:3333/api/agenda?casa=camara'
curl 'localhost:3333/api/proposicoes?tipo=PL,PEC&q=saude&casa=senado'
curl 'localhost:3333/api/proposicoes/camara/2560355'
```

Períodos padrão (fuso de Brasília): presença e votos do parlamentar, 30 dias até hoje; votações, 7 dias até
hoje; agenda, de hoje a +7 dias; proposições, 30 dias até hoje (tipos `PL,PEC,PLP,MPV`). Datas em
`AAAA-MM-DD`, com `inicio <= fim` e no máximo 365 dias. Se só uma das datas vier, a outra é completada pelo
padrão. `limite` de `/api/votacoes`: padrão 20, máximo 50. `limite` de `/api/proposicoes`: padrão 50, máximo 200 (corta depois da ordenação e da intercalação das Casas).

### Erros

Todos no formato `{ erro: { codigo, mensagem, fonte } }`, com mensagem em português.

| Status | `codigo`                              | Quando                                                                                     |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------ |
| 400    | `parametro_invalido` (`fonte: 'api'`) | query ou parâmetro de caminho inválido (casa, data, período, uf, limite, tipo, id)         |
| 404    | `nao_encontrado` (`fonte: 'api'`)     | id inexistente ou rota desconhecida                                                        |
| 429    | `limite_excedido` (`fonte: 'api'`)    | rate limit (padrão 120 requisições por minuto por IP; `/api/health` fica de fora)          |
| 502    | `FONTE_*` (`fonte`: nome da Casa)     | a API externa falhou (timeout, indisponível, resposta inválida) e não há outra Casa a usar |

### Falha parcial: `avisos`

Quando `casa` **não** é informada e só uma das Casas falha, a resposta é `200` com o resultado da outra e
`avisos: [{ casa, fonte, mensagem }]` indicando quem falhou. Só vira `502` se as duas falharem. Com `casa`
informada, qualquer falha da fonte é `502`. Em todas as listas o campo `avisos` está sempre presente
(`[]` quando está tudo certo). Também há avisos para falhas pontuais dentro de uma consulta da Câmara (a pauta de um
evento, os votos de uma votação), nas quais o item é mantido ou a lista sinaliza que pode estar incompleta.

### Decisões das rotas

- **Listas com envelope**: `/api/votacoes`, `/api/agenda` e `/api/proposicoes` devolvem `{ itens, avisos }` e não um
  array puro (o PRD diz `Votacao[]`, etc.), porque um array não tem onde carregar os `avisos`.
- **Presença da Câmara**: sessões deliberativas do Plenário no período (eventos do órgão `PLEN`, id resolvido por
  `/orgaos?sigla=PLEN`, com 180 de reserva), filtradas por `descricaoTipo` "Sessão Deliberativa" (códigos 110 e 204 em
  `/referencias/eventos/codTipoEvento`; sessões canceladas ficam de fora), cruzadas com `/deputados/{id}/eventos`.
  `percentual` = presenças / sessões (uma casa decimal; `null` sem sessões). Não desconta licenças (diferente do
  Senado); isso está dito em `metodologia`. `eventos` traz as sessões em que o deputado esteve presente. No Senado, usa o
  cálculo pronto (`calcularPresenca`), com os campos extras (`ausenciasJustificadas`, `sessoes`...).
- **Votos do parlamentar na Câmara (custo)**: a Câmara não tem endpoint por deputado. A rota busca as votações do Plenário
  no período (`/votacoes?idOrgao=180`) e, para **cada uma**, `/votacoes/{id}/votos`, procurando o deputado. Ou seja, 1
  chamada de lista mais N chamadas (N é o número de votações do Plenário no período: dezenas por mês). As chamadas respeitam o
  limite de 5 simultâneas e usam o TTL de histórico (24 h) por votação, então o custo real é só da primeira consulta
  de cada votação; depois ela fica em cache para qualquer deputado. Por isso o período máximo dessa rota na Câmara é de
  **90 dias**. Só aparecem as votações nominais em que o deputado tem voto registrado. Votação cujos votos falharam
  gera `avisos`. No Senado há `GET /votacao?codigoParlamentar=` e o custo é uma chamada.
- **Enriquecimento de `/api/votacoes` (Câmara)**: a lista não traz placar nem se é nominal. Ordenamos por data, pegamos as
  `limite` mais recentes e consultamos os votos de cada (`nominal` = há votos; `placar` calculado deles). Votações de
  períodos passados usam o TTL de histórico. Com as duas Casas, cada uma contribui com até `limite` e o resultado final é
  cortado em `limite`.
- **Detalhe da votação**: `tipoVotacao` é `nominal`, `simbolica` (Câmara, sem votos) ou `secreta` (Senado, onde o
  `/votacao` só devolve nominais e secretas); `mensagem` traz o aviso a exibir nos dois últimos casos. O Senado não publica
  orientações de bancada: `orientacoes` vem vazio.
- **Agenda**: na Câmara, eventos do Plenário (todos os tipos) + pauta de cada um (uma chamada por evento, 5 simultâneas).
  No Senado, a agenda do plenário (que mistura sessões do Congresso).
- **Proposições**: lista sem paginação para o cliente; a Câmara segue todas as páginas (`rel=next`) e por isso um período
  com muitas proposições pode demorar a frio. Com as duas Casas, as listas são intercaladas.
- **404**: id inexistente (erro 404 da fonte, ou o Senado respondendo com envelope vazio) vira `nao_encontrado`. Formato
  inválido de id (não numérico, por exemplo) vira `parametro_invalido`.
- **Validação com Zod** nos parâmetros de query e de caminho; parâmetros vazios (`?nome=`) contam como ausentes.
  Parâmetros desconhecidos são ignorados.
- **Estrutura**: `src/rotas/*` só valida e responde; a lógica fica em `src/servicos/*`, que recebe os clientes por injeção
  (`criarApp({ clientes })`) para os testes usarem versões simuladas.

### Medições (smoke contra as APIs reais, 29/10/2026)

Tempo da primeira consulta (cache frio no BFF) e da segunda (cache quente). A frio, o tempo é dominado pelas APIs do
governo, que variam (de 0,2 s a 10 s para a mesma consulta); algumas rotas já pegam sub-consultas em cache de rotas
anteriores.

| Rota                                                       | Status | A frio | Quente |
| ---------------------------------------------------------- | ------ | ------ | ------ |
| `/api/parlamentares?nome=Nikolas`                          | 200    | 1,44 s | 2 ms   |
| `/api/parlamentares/camara/209787`                         | 200    | 0,08 s | 2 ms   |
| `/api/parlamentares/senado/6335`                           | 200    | 0,09 s | 1 ms   |
| `/api/parlamentares/camara/209787/presenca`                | 200    | 1,13 s | 2 ms   |
| `/api/parlamentares/senado/6335/presenca`                  | 200    | 0,46 s | 3 ms   |
| `/api/parlamentares/camara/209787/votos` (39 votações)     | 200    | 3,57 s | 3 ms   |
| `/api/parlamentares/senado/6335/votos`                     | 200    | 2 ms\* | 1 ms   |
| `/api/votacoes` (7 dias)                                   | 200    | 0,39 s | 2 ms   |
| `/api/votacoes?inicio=2026-09-01&fim=2026-10-28&limite=50` | 200    | 1,88 s | 3 ms   |
| `/api/votacoes/camara/2236186-60` (nominal)                | 200    | 0,09 s | 2 ms   |
| `/api/votacoes/senado/591273-7108` (nominal)               | 200    | 0,07 s | 1 ms   |
| `/api/votacoes/senado/586477-7104` (secreta)               | 200    | 0,06 s | 1 ms   |
| `/api/votacoes/camara/2620905-56` (simbólica)              | 200    | 0,09 s | 1 ms   |
| `/api/agenda`                                              | 200    | 0,50 s | 2 ms   |
| `/api/proposicoes` (30 dias, 100 KB)                       | 200    | 0,48 s | 4 ms   |
| `/api/proposicoes/camara/2560355`                          | 200    | 0,49 s | 1 ms   |
| `/api/proposicoes/senado/160005`                           | 200    | 0,45 s | 1 ms   |

\* reaproveitou a consulta da presença do mesmo senador (mesma chamada ao Senado, em cache).

## Decisões

- **Cliente HTTP genérico** (`ClienteHttp`): `fetch` nativo, timeout de 10 s, até 3 tentativas com
  backoff exponencial (500 ms, 1 s) em 5xx, 429, timeout e erro de rede; nunca repete 4xx. No máximo
  5 requisições simultâneas por instância (uma instância por fonte). Envia `User-Agent` do projeto.
  Cache em memória com `lru-cache`, TTL por chamada, e junção de pedidos idênticos em andamento.
- **Erros**: `ErroFonte` carrega `codigo`, `fonte` e mensagem em português; o handler da API o
  converte em `502 { erro: { codigo, mensagem, fonte } }`.
- **Cliente da Câmara** devolve os modelos de domínio já normalizados (`casa: 'camara'`) e segue
  `rel=next` até o fim (limite de 100 páginas por consulta).
- **Votação simbólica**: lista de votos vazia gera `nominal: false`. O placar é calculado a partir dos
  votos (`Sim`, `Não`, `Abstenção`; o resto, como `Obstrução` e `Artigo 17`, entra em `outros`).
- **`votoExplicado`** (Câmara): texto curto em linguagem simples para cada tipo de voto.
- **Resumo da proposição**: montado só com dados oficiais (ementa, situação, temas e autores). Sem IA.
- TTL por período: consultas cujo `dataFim` já passou usam o TTL de histórico.
- Testes sem rede: o `fetch` é injetado e as respostas vêm das fixtures gravadas da API real.

## Divergências entre o PRD e a API real da Câmara (confirmadas em 29/10/2026)

- `GET /eventos/{id}/deputados` responde 400 se receber `itens`. O cliente não envia `itens` nos
  endpoints de detalhe (`pauta`, `deputados`, `votacoes`, `votos`, `orientacoes`, `autores`,
  `tramitacoes`, `temas`); esses devolvem tudo de uma vez, sem `rel=next`. `itens=100` só vai nas listas
  principais (`deputados`, `eventos`, `votacoes`, `proposicoes`, `orgaos`, eventos do deputado).
- Listagens de votações (`/votacoes`, `/eventos/{id}/votacoes`, `/proposicoes/{id}/votacoes`) não trazem
  placar nem informam se é nominal. Só `/votacoes/{id}/votos` permite saber. Nas listas, o cliente devolve
  `nominal: false` e placar zerado; use `obterVotacao` para o valor real.
- `ultimoStatus.email` do detalhe do deputado costuma vir nulo; o e-mail útil está em
  `ultimoStatus.gabinete.email` (usado como alternativa).
- O detalhe do deputado inclui `cpf`; o campo é descartado (e removido das fixtures).
- Item de pauta: `relator` é um objeto de deputado (usamos `relator.nome`); há também `titulo` e
  `proposicaoRelacionada_`. `proposicao_` pode ser um requerimento, não a matéria principal.
- Votação: `proposicaoObjeto` é texto ("PL 703/2022") com `uriProposicaoObjeto`; o detalhe usa
  `proposicoesAfetadas` e `objetosPossiveis`. A data útil é `dataHoraRegistro` (há também `data`).
- Órgão `PLEN` tem id 180 (`tipoOrgao: "Plenário Virtual"`).
- `ementaDetalhada` das proposições costuma vir vazia (`""`); tratada como nula.
- Tipos de voto vistos: `Sim`, `Não`, `Artigo 17`; `Abstenção` e `Obstrução` constam na documentação.

## Divergências entre o PRD e a API real do Senado (confirmadas em 29/10/2026)

Swagger: `https://legis.senado.leg.br/dadosabertos/v3/api-docs`. Links `http` devolvidos pela API são
trocados por `https`. O Senado não tem ementa detalhada (`ementaDetalhada` é `null`).

- **Serviços legados marcados DEPRECATED** (desativação prevista para 2026-02-01):
  `/plenario/lista/votacao`, `/senador/{cod}/votacoes` e `/materia/*`. Usamos `GET /votacao`: datas ISO,
  janela máxima de 1 ano, só votações nominais e secretas. Quando os totais vêm nulos, o placar é contado
  dos votos. Em votação secreta o voto individual só indica "Votou".
- **Votações do senador**: `GET /votacao?codigoParlamentar=`. **Votação por id**: `GET /votacao?codigoSessao=`;
  `Votacao.id` é composto: `{codigoSessao}-{codigoSessaoVotacao}`.
- **Afastamentos**: `GET /senador/{cod}/licencas` (não existe `/afastamentos`), com datas `AAAAMMDD`
  (ISO dá 400). Senadores afastados agora: `GET /senador/afastados`.
- **Agenda**: `GET /plenario/agenda/mes/{AAAAMMDD}` (o `AAAAMM` do PRD dá 400). A resposta mistura sessões do
  Senado e do Congresso; só as deliberativas têm pauta.
- **Proposições**: `GET /processo` (datas ISO; `sigla` aceita um único valor; sem paginação). Detalhe via
  `codigoMateria` e depois `idProcesso`. `Proposicao.id` é o `codigoMateria`. Fallback: `/materia/*`.
- **Presença**: calculada por sessão, a partir das votações do senador, descontando as licenças.
  `AP` e `MIS` (atividade parlamentar e missão oficial) contam como ausência justificada, separadas da
  ausência simples. Decisão confirmada pelo produto em 29/10/2026. `percentual` é `null` quando não há
  sessões no período.
- **Cliente HTTP**: o cliente do Senado recebe o transporte por injeção (`ObterJson`). `criarObterJsonSenado`
  /`criarClienteSenadoHttp` o ligam ao `ClienteHttp` (`Accept: application/json`, mesmo User-Agent da Câmara)
  e traduzem o `ttl` simbólico (`listas`, `perfis`, `historico`) para os milissegundos do config.

## Pendências

- `/api/proposicoes` tem `limite`, mas sem paginação: a Câmara ainda é lida inteira (só a resposta é cortada).
- Presença da Câmara não desconta licenças nem afastamentos.
