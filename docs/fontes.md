# Fontes: APIs da Câmara e do Senado

Como os clientes HTTP consomem as APIs públicas e onde a API real diverge do que o
[PRD](PRD.md) descreve. Se um endpoint mudar, registre aqui.

## Decisões dos clientes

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
- `/votacoes` e `/proposicoes` respondem 400 a períodos de mais de 3 meses (confirmado em 16/12/2026). O
  cliente divide o período em janelas de até 90 dias e junta os resultados. `/eventos` e
  `/deputados/{id}/eventos` aceitam períodos maiores e não são divididos.
- Em `/votacoes`, `dataFim` é exclusiva: um período de 28/10 a 28/10 volta vazio. O cliente pede um dia a mais.
  Em `/proposicoes`, `/eventos` e `/deputados/{id}/eventos` a data final entra no resultado.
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
