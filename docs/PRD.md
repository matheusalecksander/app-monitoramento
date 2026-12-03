# PRD — Monitor do Congresso

> Cópia local do PRD (fonte: https://claude.ai/artifact/PpyB5C4MGpCuAmPzvKbbAs). Decisão de 29/10/2026: sem integração com IA no MVP.

Aplicação web para acompanhar, de forma simples, a atividade da Câmara dos Deputados e do Senado Federal: presença de parlamentares, votações e votos nominais, próximas pautas, proposições apresentadas e seus detalhes e resumos.

## 1. Objetivo

Dar a qualquer cidadão, sem conhecimento técnico ou legislativo, uma visão clara do que acontece no Congresso. Cada dado exibido precisa ter um rótulo em linguagem simples e uma explicação curta (tooltip ou texto de ajuda) dizendo o que ele significa.

## 2. Escopo do MVP

1. Busca e perfil de parlamentares (deputados e senadores): foto, partido, UF, contato.
2. Presença: eventos e sessões em que o parlamentar registrou presença em um período, com comparação contra o total de sessões deliberativas do período.
3. Votações: lista de votações recentes, resultado e como cada parlamentar votou.
4. Agenda e pauta: o que será discutido e votado nos próximos dias.
5. Proposições: projetos apresentados recentemente, detalhes, autores, tramitação, link do texto integral e resumo.
6. Compartilhamento: toda página tem URL própria e botão de compartilhar (Web Share API, com fallback de copiar link).

Fora do escopo do MVP: resumo de proposições por IA, login, notificações push, despesas da cota parlamentar (deixar preparado como extensão).

## 3. Stack e arquitetura

- Monorepo com `apps/web` e `apps/api` (pnpm workspaces).
- Front: React + Vite + TypeScript, React Router, TanStack Query para cache e estados de carregamento, Tailwind CSS. Interface em português do Brasil.
- Back: Node.js 20+ com Fastify + TypeScript. Usar `fetch` nativo, `@fastify/cors`, `@fastify/rate-limit`, validação com Zod ou TypeBox.
- O back funciona como BFF: consome as APIs públicas, normaliza Câmara e Senado num formato único e faz cache em memória (ex.: `lru-cache`), com TTL de 10 min para listas, 1 h para perfis e 24 h para dados históricos.
- O front nunca chama as APIs governamentais direto. Isso evita CORS, centraliza o cache e esconde o XML do Senado.
- Testes: Vitest no front e no back; mocks das APIs externas com fixtures JSON gravadas.

## 4. APIs externas

Importante para quem for implementar: antes de codar cada cliente, abra a documentação Swagger e confirme os caminhos e campos. Os endpoints do Senado, em especial, passaram por migrações. Se algum caminho deste PRD não responder, consulte a documentação e adapte, registrando a mudança em `docs/fontes.md`.

### 4.1 Câmara dos Deputados

- Base: `https://dadosabertos.camara.leg.br/api/v2`
- Documentação: https://dadosabertos.camara.leg.br/swagger/api.html
- Formato: JSON com header `Accept: application/json`. Toda resposta segue `{ "dados": ..., "links": [{ "rel": "self|next|first|last", "href": "..." }] }`.
- Paginação: parâmetros `pagina` e `itens` (máximo 100). Siga o link `rel=next` até ele não existir.
- Datas: `AAAA-MM-DD`.

Endpoints:

- `GET /deputados?nome=&siglaUf=&siglaPartido=&ordem=ASC&ordenarPor=nome` — deputados em exercício. Itens: `id`, `uri`, `nome`, `siglaPartido`, `siglaUf`, `idLegislatura`, `urlFoto`, `email`.
- `GET /deputados/{id}` — detalhe: `id`, `nomeCivil`, `ultimoStatus` (`nome`, `siglaPartido`, `siglaUf`, `urlFoto`, `situacao`, `condicaoEleitoral`, `gabinete` com `sala`, `predio`, `telefone`, `email`), `redeSocial`, `dataNascimento`, `municipioNascimento`.
- `GET /deputados/{id}/eventos?dataInicio=&dataFim=` — eventos em que o deputado registrou presença. Itens: `id`, `dataHoraInicio`, `dataHoraFim`, `situacao`, `descricaoTipo`, `descricao`, `localCamara`, `orgaos`.
- `GET /eventos?dataInicio=&dataFim=&codTipoEvento=&idOrgao=` — eventos da Casa. Plenário: órgão sigla `PLEN` (id em `GET /orgaos?sigla=PLEN`). Tipos em `GET /referencias/eventos/codTipoEvento`.
- `GET /eventos/{id}` — detalhe do evento.
- `GET /eventos/{id}/pauta` — itens: `ordem`, `topico`, `regime`, `proposicao_` (`id`, `siglaTipo`, `numero`, `ano`, `ementa`), `relator`, `situacaoItem`.
- `GET /eventos/{id}/deputados` — deputados presentes.
- `GET /eventos/{id}/votacoes` — votações do evento.
- `GET /votacoes?dataInicio=&dataFim=&idOrgao=&ordem=DESC&ordenarPor=dataHoraRegistro` — itens: `id` (string), `data`, `dataHoraRegistro`, `siglaOrgao`, `descricao`, `aprovacao` (1 aprovada, 0 rejeitada, pode vir nulo), `proposicaoObjeto`.
- `GET /votacoes/{id}` — detalhe com `proposicoesAfetadas` e `objetosPossiveis`.
- `GET /votacoes/{id}/votos` — votos nominais: `tipoVoto` (Sim, Não, Abstenção, Obstrução, Artigo 17), `dataRegistroVoto`, `deputado_` (`id`, `nome`, `siglaPartido`, `siglaUf`, `urlFoto`). Lista vazia = votação simbólica: exibir isso explicitamente.
- `GET /votacoes/{id}/orientacoes` — orientação de cada partido ou bloco.
- `GET /proposicoes?dataApresentacaoInicio=&dataApresentacaoFim=&siglaTipo=PL,PEC,PLP,MPV&keywords=&ordem=DESC&ordenarPor=id` — itens: `id`, `siglaTipo`, `numero`, `ano`, `ementa`.
- `GET /proposicoes/{id}` — `ementa`, `ementaDetalhada`, `keywords`, `dataApresentacao`, `urlInteiroTeor`, `descricaoTipo`, `statusProposicao` (`dataHora`, `siglaOrgao`, `descricaoSituacao`, `descricaoTramitacao`, `despacho`, `regime`, `apreciacao`).
- `GET /proposicoes/{id}/autores` — `nome`, `tipo`, `uri`, `ordemAssinatura`, `proponente`.
- `GET /proposicoes/{id}/tramitacoes` — `dataHora`, `sequencia`, `siglaOrgao`, `descricaoTramitacao`, `descricaoSituacao`, `despacho`.
- `GET /proposicoes/{id}/temas` — temas.
- `GET /proposicoes/{id}/votacoes` — votações da proposição.
- `GET /orgaos?sigla=` — órgãos.
- Extensão futura: `GET /deputados/{id}/despesas?ano=&mes=`.

Erros: 400 para parâmetro inválido, 404 para id inexistente, 5xx ou timeout ocasionais. Timeout de 10 s e até 3 tentativas com backoff exponencial.

### 4.2 Senado Federal

- Base: `https://legis.senado.leg.br/dadosabertos`
- Swagger: https://legis.senado.leg.br/dadosabertos/api-docs/swagger-ui/index.html
- Portal: https://www12.senado.leg.br/dados-abertos
- Formato: XML por padrão. Adicione `.json` no fim do caminho ou envie `Accept: application/json`. O JSON é aninhado e listas com um só item podem vir como objeto: normalize sempre com `toArray()`.
- Datas costumam ser `AAAAMMDD`.

Endpoints (caminhos reais confirmados em 29/10/2026; Swagger em `/dadosabertos/v3/api-docs`):

- `GET /senador/lista/atual` — caminho `ListaParlamentarEmExercicio.Parlamentares.Parlamentar[].IdentificacaoParlamentar` com `CodigoParlamentar`, `NomeParlamentar`, `NomeCompletoParlamentar`, `SiglaPartidoParlamentar`, `UfParlamentar`, `UrlFotoParlamentar`, `UrlPaginaParlamentar`, `EmailParlamentar`. Links `http` são trocados por `https`.
- `GET /senador/{codigo}` — detalhe. `GET /senador/afastados` — senadores afastados agora.
- `GET /votacao?codigoParlamentar=` — votações do senador (substitui `/senador/{cod}/votacoes`, DEPRECATED). `SiglaDescricaoVoto`: Sim, Não, Abstenção, P-NRV, AP e outros; montar dicionário de siglas com explicação.
- `GET /senador/{codigo}/licencas` — licenças e afastamentos, datas `AAAAMMDD` (ISO dá 400). Não existe `/afastamentos`.
- `GET /plenario/agenda/mes/{AAAAMMDD}` e `GET /plenario/agenda/dia/{AAAAMMDD}` — agenda do plenário (`AAAAMM` dá 400). Mistura Senado e Congresso; só sessões deliberativas têm pauta.
- `GET /votacao?dataInicio=&dataFim=` — votações do plenário (datas ISO, janela máxima de 1 ano, só nominais e secretas; placar contado dos votos quando os totais vêm nulos; na secreta o voto só indica "Votou"). Votação por id: `GET /votacao?codigoSessao=`; `Votacao.id` = `{codigoSessao}-{codigoSessaoVotacao}`. `/plenario/lista/votacao` é DEPRECATED (desativação prevista 2026-02-01).
- Proposições: `GET /processo` (datas ISO; `sigla` aceita um valor só; sem paginação). Detalhe via `codigoMateria` e depois `idProcesso`; `Proposicao.id` = `codigoMateria`. Fallback legado `/materia/*` (DEPRECATED). O Senado não tem ementa detalhada (`null`).

Presença no Senado: sem endpoint de frequência. Calculada por sessão a partir das votações do senador (votou ou não), descontando licenças. `AP` e `MIS` contam como ausência justificada, separadas da ausência (decisão confirmada pelo produto em 29/10/2026). `percentual` é `null` quando não há sessões. Deixar claro na interface que é um indicador baseado em votações nominais.

## 5. API interna (Fastify)

JSON normalizado em camelCase. `casa` vale `camara` ou `senado`.

- `GET /api/parlamentares?casa=&nome=&uf=&partido=` → `{ itens: Parlamentar[] }`
- `GET /api/parlamentares/:casa/:id` → `Parlamentar` com detalhes
- `GET /api/parlamentares/:casa/:id/presenca?inicio=&fim=` → `{ sessoesNoPeriodo, presencas, percentual (número, ou null sem sessões), eventos: Evento[], metodologia: string }`
- `GET /api/parlamentares/:casa/:id/votos?inicio=&fim=` → votos com votação e proposição
- `GET /api/votacoes?casa=&inicio=&fim=` → `Votacao[]`
- `GET /api/votacoes/:casa/:id` → votação com votos nominais, orientações e placar
- `GET /api/agenda?casa=&inicio=&fim=` → eventos com itens de pauta
- `GET /api/proposicoes?casa=&inicio=&fim=&tipo=&q=` → `Proposicao[]`
- `GET /api/proposicoes/:casa/:id` → detalhe com autores, tramitação, link do texto e resumo
- `GET /api/health`

Modelos:

- `Parlamentar`: `id`, `casa`, `nome`, `partido`, `uf`, `fotoUrl`, `email`, `situacao`, `urlOficial`.
- `Evento`: `id`, `casa`, `inicio`, `fim`, `tipo`, `descricao`, `local`, `situacao`, `pauta: ItemPauta[]`.
- `ItemPauta`: `ordem`, `proposicao` (resumo), `relator`, `regime`, `situacao`.
- `Votacao`: `id`, `casa`, `data`, `descricao`, `resultado` (`aprovada`, `rejeitada`, `indefinido`), `nominal: boolean`, `placar` (`sim`, `nao`, `abstencao`, `outros`), `proposicao`.
- `Voto`: `parlamentar`, `voto`, `votoExplicado`.
- `Proposicao`: `id`, `casa`, `tipo`, `numero`, `ano`, `identificacao` (ex.: "PL 1234/2026"), `ementa`, `ementaDetalhada`, `dataApresentacao`, `situacaoAtual`, `orgaoAtual`, `autores`, `tramitacao`, `urlTextoIntegral`, `urlOficial`, `resumo`.
- Erro padrão: `{ erro: { codigo, mensagem, fonte } }`, 502 quando a API externa falhar, mensagem amigável em português.

## 6. Resumo das proposições

- Resumo montado com `ementa`, `ementaDetalhada`, `keywords`, temas, autores e situação atual, sempre a partir dos dados oficiais.
- Sem integração com IA no MVP.

## 7. Interface web

Princípios: linguagem simples, nada de siglas sem explicação, hierarquia visual clara, mobile first, acessível (WCAG AA, teclado, contraste, textos alternativos).

Páginas:

1. Início: "O que está na pauta esta semana", "Últimas votações" e "Projetos apresentados recentemente", com filtro global Câmara/Senado/ambos e busca de parlamentar no topo.
2. Parlamentar (`/parlamentar/:casa/:id`): foto, nome, partido, UF, contato; abas Presença, Votos e Projetos de autoria. Presença com percentual em destaque, período selecionável e metodologia explicada.
3. Votações (`/votacoes`) e detalhe (`/votacoes/:casa/:id`): resultado com selo verde/vermelho, placar em barras, orientação dos partidos, tabela de votos filtrável por partido, UF e voto. Simbólica mostra "Votação simbólica: não há registro de como cada parlamentar votou".
4. Agenda (`/agenda`): calendário ou lista por dia, com itens de pauta e links para proposições.
5. Proposições (`/proposicoes`) e detalhe (`/proposicoes/:casa/:id`): identificação, resumo em destaque, "Situação atual" explicada, linha do tempo da tramitação, autores, botão "Ler texto oficial".
6. Glossário (`/glossario`): ementa, tramitação, regime de urgência, votação simbólica, obstrução, PL, PEC, PLP, MPV. Cada termo técnico na interface linka para cá ou tem tooltip.

Componentes: skeleton de carregamento, estado vazio com explicação, erro amigável com "tentar de novo", data de última atualização e fonte ("Fonte: Câmara dos Deputados — Dados Abertos") em cada bloco, botão de compartilhar em cada página.

## 8. Requisitos não funcionais

- Respeitar as APIs públicas: no máximo 5 requisições concorrentes por fonte, cache agressivo, User-Agent identificando o projeto.
- BFF abaixo de 1 s com cache quente.
- Logs estruturados com pino (logger do Fastify).
- `.env`: `PORT`, `CACHE_TTL_*`, `VITE_API_URL`.
- Scripts: `dev` (front e back juntos), `build`, `test`, `lint`. README com instruções de uso e deploy; decisões sobre endpoints das fontes em `docs/fontes.md`.

## 9. Critérios de aceite

1. Buscar "Nikolas" retorna o deputado e o perfil mostra presença no período escolhido com a metodologia explicada.
2. Votação nominal mostra placar e voto de cada deputado; simbólica mostra o aviso.
3. A agenda da semana lista os itens de pauta das duas Casas.
4. Uma proposição mostra ementa, resumo, autores, situação, tramitação e link para o texto oficial.
5. Todo termo técnico tem explicação acessível.
6. Funciona bem no celular e toda página pode ser compartilhada por link.
7. Falhas das APIs externas aparecem como mensagem amigável, sem quebrar a página.

## 10. Ordem de implementação

1. Estrutura do monorepo e clientes HTTP com retry e cache.
2. Cliente da Câmara e normalizadores, com testes.
3. Cliente do Senado, conferindo o Swagger, com `toArray()` e testes.
4. Rotas do BFF.
5. Front: layout, Início, Parlamentar, Votações, Agenda, Proposições, Glossário.
6. Acessibilidade e README.
