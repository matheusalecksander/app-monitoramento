# API do BFF (`/api`)

Contrato das rotas internas, formato de erros e decisões de cada rota. Para as fontes
(Câmara e Senado), veja [`fontes.md`](fontes.md).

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

## Erros

Todos no formato `{ erro: { codigo, mensagem, fonte } }`, com mensagem em português.

| Status | `codigo`                              | Quando                                                                                     |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------ |
| 400    | `parametro_invalido` (`fonte: 'api'`) | query ou parâmetro de caminho inválido (casa, data, período, uf, limite, tipo, id)         |
| 404    | `nao_encontrado` (`fonte: 'api'`)     | id inexistente ou rota desconhecida                                                        |
| 429    | `limite_excedido` (`fonte: 'api'`)    | rate limit (padrão 120 requisições por minuto por IP; `/api/health` fica de fora)          |
| 502    | `FONTE_*` (`fonte`: nome da Casa)     | a API externa falhou (timeout, indisponível, resposta inválida) e não há outra Casa a usar |

## Falha parcial: `avisos`

Quando `casa` **não** é informada e só uma das Casas falha, a resposta é `200` com o resultado da outra e
`avisos: [{ casa, fonte, mensagem }]` indicando quem falhou. Só vira `502` se as duas falharem. Com `casa`
informada, qualquer falha da fonte é `502`. Em todas as listas o campo `avisos` está sempre presente
(`[]` quando está tudo certo). Também há avisos para falhas pontuais dentro de uma consulta da Câmara (a pauta de um
evento, os votos de uma votação), nas quais o item é mantido ou a lista sinaliza que pode estar incompleta.

## Decisões das rotas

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
