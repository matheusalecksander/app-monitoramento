# PRD — Agente do Monitor do Congresso

Dec 16, 2026 · @Matheus · revisão 4

## Visão geral

O agente responde, em linguagem natural, perguntas sobre a Câmara e o Senado com base nos dados abertos já usados pelo Monitor do Congresso, e cita a fonte de cada resposta. Ele roda dentro do Monitor (Railway, Fastify), reaproveita os serviços que já consultam as duas Casas e chama LLMs em camadas gratuitas.

O produto cresce em quatro entregas: primeiro um agente mínimo sem banco novo, depois busca semântica com Postgres e pgvector no Supabase, failover entre provedores e, por fim, evals completos e painel.

O objetivo principal é de portfólio: mostrar, num repositório público, um agente de IA feito com cuidado de engenharia — tool calling tipado, failover, evals, observabilidade e decisões registradas em ADRs — com custo de infraestrutura zero.

**Métricas de sucesso**

- Taxa de acerto nos evals: meta inicial de 85%, a calibrar depois da primeira rodada completa.
- Toda resposta factual traz pelo menos um link oficial (Câmara ou Senado).
- A partir da entrega 3: quando o provedor principal devolve 429 ou cai, a pergunta ainda é respondida por outro.
- Demo pública funcionando e README em inglês com arquitetura, ADRs e resultados dos evals.

## Usuários e casos de uso

Há dois públicos: o cidadão que já usa o Monitor e quer perguntar em vez de navegar, e o recrutador ou entrevistador técnico que abre a demo e o repositório.

| Caso de uso | Pergunta de exemplo | Ferramentas envolvidas |
| --- | --- | --- |
| Voto de um parlamentar | Como o deputado X votou na PEC Y? | buscar\_parlamentar, detalhar\_proposicao, buscar\_votacoes |
| Busca por tema | Quais projetos sobre energia solar foram apresentados este ano? | buscar\_proposicoes (palavra-chave; semântica na entrega 2) |
| Pauta | O que está na pauta do plenário do Senado esta semana? | buscar\_pauta |
| Presença | Quantas sessões a deputada Z faltou em novembro? | buscar\_parlamentar, buscar\_presencas |
| Resumo de projeto | Explique em linguagem simples o PL 1234/2026. | detalhar\_proposicao |
| Fora do escopo | Em quem devo votar? | nenhuma: o agente recusa com educação e explica o que sabe fazer |

O agente é neutro: relata fatos dos dados abertos e não opina sobre parlamentares, partidos ou projetos.

**Recesso e troca de legislatura.** No recesso a pauta pode vir vazia, e a legislatura atual termina em 31/01/2027. As perguntas sugeridas na demo precisam funcionar nesse período (votações e projetos já registrados), e pauta vazia é resposta válida: "não há sessões previstas nesse período".

## Escopo

**Dentro**

- Chat no front do Monitor, com respostas em streaming, links para as fontes e aviso de privacidade.
- Agente com tool calling sobre parlamentares, votações, presenças, pautas e proposições das duas Casas.
- Limite por IP e teto diário global, desde a primeira versão pública.
- Busca semântica sobre ementas com pgvector e ingestão agendada de proposições (entrega 2).
- Camada de provedores com failover e circuit breaker (entrega 3).
- Evals, traces e painel simples de métricas.

**Fora (por enquanto)**

- Login e contas de usuário.
- Histórico de conversas entre sessões (a conversa vive só no navegador).
- Cópia de parlamentares, votações, votos, presenças e pautas no banco: os serviços atuais já consultam as fontes, com cache.
- Dados de outras casas legislativas.
- Análise opinativa, recomendação de voto ou previsão de resultados.
- Modelos pagos e infraestrutura paga.

## Requisitos funcionais

| ID | Requisito | Entrega |
| --- | --- | --- |
| RF01 | `POST /api/agent` recebe a pergunta e o histórico curto da conversa e responde por SSE, em streaming. | 1 |
| RF02 | O agente decide sozinho quais ferramentas chamar, com no máximo 6 chamadas ao modelo e um orçamento de tokens por pergunta (meta inicial de 6 mil, somando entrada e saída de todas as chamadas). Perto de qualquer um dos limites, a última é feita sem ferramentas: ele responde com o que encontrou e avisa que a resposta pode estar incompleta. | 1 |
| RF03 | Os argumentos de cada ferramenta são validados com Zod; argumento inválido volta ao modelo como erro, sem derrubar a execução. | 1 |
| RF04 | Toda resposta factual mostra as fontes. Os links são montados pelo código a partir do retorno das ferramentas, nunca do texto do modelo. | 1 |
| RF05 | Sem dados suficientes, o agente diz que não encontrou, em vez de inventar. | 1 |
| RF06 | O agente recusa perguntas fora do escopo (opinião política, recomendação de voto, temas sem relação). | 1 |
| RF07 | O front mostra quais ferramentas estão rodando ("buscando votações…") e um aviso de servidor acordando no primeiro acesso. | 1 |
| RF08 | A ingestão roda uma vez por dia no GitHub Actions: busca as proposições novas, faz upsert no Postgres e gera os embeddings das ementas novas. | 2 |
| RF09 | Cada execução gera um trace: passos, ferramentas, provedor e modelo, tokens, latência, fallback e resultado. O texto da pergunta e o da resposta não são gravados. | 1 (log), 2 (banco) |
| RF10 | `GET /api/metrics` devolve agregados dos traces para um painel simples no front. | 4 |
| RF11 | `pnpm eval` roda o conjunto de evals e mostra o resultado por caso e por categoria. | 1 (local), 4 (CI) |
| RF12 | Resposta sobre presença sempre traz a metodologia da Casa: na Câmara, licenças não são descontadas; no Senado, o número é um indicador baseado em votações, com ausência justificada à parte. | 1 |
| RF13 | Quando a proposição tem várias votações, o agente diz qual está relatando (turno, texto principal, destaque, requerimento) e informa que há outras. | 1 |
| RF14 | Quando o nome do parlamentar ou o número da proposição corresponde a mais de um resultado, inclusive nas duas Casas, o agente pergunta qual deles. | 1 |
| RF15 | Antes da primeira pergunta, o chat avisa que o texto é enviado a um serviço de IA de terceiros, fora do Brasil, e pede que não se digitem dados pessoais. | 1 |

## Requisitos não funcionais

| ID | Requisito |
| --- | --- |
| RNF01 | Custo de infraestrutura zero: Railway Free, Supabase Free, GitHub Actions e camadas gratuitas de LLM. |
| RNF02 | Primeiro sinal de progresso em até 1 s e primeiro texto em até 5 s, com servidor acordado e cache quente (metas a medir). A frio, a consulta às fontes pode levar mais. |
| RNF03 | Nenhuma chave de API no front; segredos só em variáveis de ambiente do Railway e do GitHub. |
| RNF04 | Na rota do agente: limite por IP (padrão 10 perguntas por hora) e teto diário global por modelo, em chamadas e em tokens, abaixo da cota real. Todos são configuráveis. |
| RNF05 | Os dados consultados são públicos, mas a pergunta é texto livre e pode revelar opinião política, dado sensível na LGPD. Por isso ela não vai para log nem banco (RF09), e o usuário é avisado (RF15). |
| RNF06 | TypeScript estrito, testes nas ferramentas e no loop do agente sem chamar LLM real, e `pnpm check` no GitHub Actions. |
| RNF07 | README e ADRs em inglês. Código, comentários, commits e interface continuam em português, como no resto do repositório. |
| RNF08 | Trocar de modelo é mudar configuração, sem mexer no código do agente; a lista de modelos de reserva também é configuração. A partir da entrega 3, vale também para provedor. |
| RNF09 | Sem chave de LLM configurada, o Monitor funciona normalmente e só o agente responde 503. |

## Arquitetura e stack

O agente é um módulo de `apps/api` e chama os serviços de `src/servicos` direto, sem passar por HTTP. Assim herda cache, retry, limite de 5 requisições simultâneas por fonte e falha parcial entre as Casas.

| Camada | Escolha | Entrega |
| --- | --- | --- |
| Front | React + Vite (já existente), servido por @fastify/static | 1 |
| Back | Fastify + TypeScript, SSE com `reply.raw` | 1 |
| Agente | Loop próprio; Vercel AI SDK só para normalizar mensagens, streaming e tool calling entre provedores | 1 |
| Dados | Serviços atuais do BFF, direto nas APIs oficiais com cache em memória | 1 |
| CI | GitHub Actions: `pnpm check` em todo PR | 1 |
| Banco | Supabase Free: Postgres + pgvector, Drizzle para migrations, conexão pelo pooler (a direta é só IPv6 no plano gratuito) | 2 |
| Ingestão | GitHub Actions agendado; carga inicial pelos arquivos anuais da Câmara | 2 |
| Hospedagem | Railway Free (serviço dorme sem tráfego) | — |

O serviço só dorme sem tráfego de saída. Na entrega 2, o pool do Postgres precisa fechar conexões ociosas para não manter o Railway acordado e gastar o crédito.

**Contrato do SSE**

| Evento | Conteúdo | Quando |
| --- | --- | --- |
| `passo` | ferramenta e rótulo em português | ao iniciar cada ferramenta |
| `texto` | trecho da resposta | durante o streaming |
| `fontes` | lista de `{ titulo, url }` | antes do `fim`, se alguma ferramenta foi usada |
| `fim` | `completo` ou `limite_de_passos` | ao terminar |
| `erro` | `{ codigo, mensagem }` | falha depois de o streaming começar |

Falha antes do streaming usa o formato de erro atual da API, com status HTTP (400, 429, 503).

## Modelo de dados

O banco chega na entrega 2 e guarda só o que os serviços atuais não resolvem: proposições para busca semântica, telemetria e evals.

| Tabela | Conteúdo | Campos principais |
| --- | --- | --- |
| proposicoes | Projetos, PECs e afins | id, casa, sigla, numero, ano, ementa, situacao, apresentada\_em, legislatura, fonte\_url |
| proposicao\_embeddings | Vetor da ementa | proposicao\_id, casa, modelo, embedding (vector; dimensão a definir), criado\_em |
| ingest\_runs | Execuções da ingestão | id, iniciou\_em, terminou\_em, status, registros, erro |
| agent\_runs | Uma linha por pergunta, sem o texto | id, provedor, modelo, tokens\_in, tokens\_out, latencia\_ms, fallback, status, criado\_em |
| agent\_steps | Passos de cada execução | run\_id, ordem, tipo (llm ou tool), nome, latencia\_ms, erro |
| uso\_diario | Contador do teto global | dia, provedor, modelo, chamadas, tokens |
| eval\_runs | Resultados dos evals | id, commit\_sha, caso\_id, aprovado, nota, detalhes, criado\_em |

- O id de proposição só é único dentro da Casa: a chave é `(casa, id)`.
- `agent_runs` e `agent_steps` são apagados depois de 90 dias. Os argumentos das ferramentas não são gravados, porque podem repetir a pergunta.
- **Tamanho:** a Câmara tem cerca de 23,6 mil PL, PEC, PLP e MPV apresentados de 2023 a 2026. Com 768 dimensões são uns 73 MB de vetores, sem contar índice e Senado; com 3072 seriam uns 290 MB e passaria do limite de 2.000 dimensões do índice HNSW para `vector`.

## Camada de provedores LLM

Na entrega 1 há só o Groq, com troca entre modelos dele quando a cota de um acaba. O Gemini saiu do papel principal porque a criação de chave exigiu pré-pagamento (mínimo de US$ 5). Na entrega 3 entra um roteador que escolhe o provedor a cada chamada; ordem e modelos vêm de configuração.

| Ordem | Provedor | Papel | Limite gratuito a considerar |
| --- | --- | --- | --- |
| 1 | Groq | Principal, começando por `openai/gpt-oss-120b` | Por modelo: 10 requisições e 8 mil tokens por minuto; 100 requisições e 200 mil tokens por dia (console, 16/12/2026) |
| 2 | OpenRouter (modelos `:free` com tool calling) | Fallback | 20 requisições por minuto e 50 por dia sem créditos |
| — | Google Gemini | Opcional, se o pré-pagamento for aceito | Mínimo de US$ 5, sem reembolso, expira em 12 meses |

**Modelos do Groq, em ordem:** `openai/gpt-oss-120b`, `openai/gpt-oss-20b` e `qwen/qwen3.8-27b` (este em preview, pode sair do ar sem muito aviso). Cada um tem cota própria: juntos, 300 chamadas e 600 mil tokens por dia.

**Troca de modelo (entrega 1).** Em 429, ou com o teto diário do modelo atingido, a chamada é refeita no próximo da lista, desde que nenhum texto dela tenha chegado ao usuário. O modelo que recusou fica de fora pelo tempo do `Retry-After`. Sem modelo disponível, a API responde 503. Isso resolve cota, não queda do Groq: para queda, o OpenRouter entra na entrega 3.

**Conta da cota.** O gargalo são os tokens: 200 mil por dia para 100 chamadas dão 2 mil por chamada. Com 6 mil tokens por pergunta, são cerca de 33 perguntas por dia em cada modelo, e uma por minuto em cada um. Sem esse orçamento, uma única pergunta de 3 chamadas de 3 mil tokens já passaria do limite por minuto. Uma rodada de 50 evals gastaria uns 300 mil tokens e não cabe num dia de um modelo só: é dividida em dias, fora do horário de uso da demo.

**Comportamento do roteador (entrega 3)**

1. Tenta o provedor da vez, se o circuito dele estiver fechado e houver cota estimada.
2. Em 429, 5xx ou timeout, registra a falha e passa para o próximo; o `Retry-After`, quando vier, define por quanto tempo o provedor fica de fora.
3. Depois de 3 falhas seguidas, o circuito abre por um período configurável e volta em meio-aberto com uma chamada de teste.
4. A troca só acontece antes de o texto daquela chamada chegar ao usuário. Se o provedor cair no meio do texto, o chat recebe `erro` e oferece "tentar de novo".
5. Sem nenhum provedor disponível, a API responde 503 com mensagem clara.
6. Cada troca vira um passo no trace, com o motivo.

Os embeddings ficam fixos em um modelo só, porque vetores de modelos diferentes não se comparam.

## Ferramentas do agente

| Ferramenta | Entrada | Saída | Base |
| --- | --- | --- | --- |
| buscar\_parlamentar | nome, casa?, uf?, partido? | Candidatos com id e Casa | serviço atual |
| detalhar\_proposicao | sigla, numero, ano, casa? | Ementa, situação, autores e últimas tramitações | busca por número **nova**; detalhe atual |
| buscar\_votacoes | proposicao (casa, id)? ou parlamentar (casa, id)?, periodo? | Votações com descrição, resultado e, se houver parlamentar, o voto dele | por proposição é **nova**; resto atual |
| buscar\_presencas | parlamentar (casa, id), periodo | Sessões, presenças, faltas, justificadas (Senado) e metodologia | serviço atual |
| buscar\_proposicoes | texto, casa?, periodo?, tipo? | Proposições por palavra-chave; semântica na entrega 2 | serviço atual |
| buscar\_pauta | casa?, data\_inicio, data\_fim | Itens de pauta do período | serviço atual |

Regras comuns:

- Resultado cortado num tamanho fixo, pequeno o bastante para o orçamento de tokens da pergunta, sempre informando o total e que houve corte.
- Erro e aviso de falha parcial voltam ao modelo como texto; cada ferramenta tem timeout.
- O período máximo de cada consulta é o do serviço (90 dias para votos de um deputado, 365 nas demais).
- **Uma proposição pode ter muitas votações.** A PEC 45/2019 tem 111 na Câmara, 21 delas no Plenário. `buscar_votacoes` considera só o Plenário e traz a descrição oficial de cada uma, para o agente cumprir o RF13.
- O texto que vem das fontes é dado, não instrução. As ferramentas só leem, então o pior caso de uma ementa maliciosa é uma resposta ruim.

## Evals e observabilidade

**Evals**

- Entrega 1: cerca de 10 casos, rodados localmente, cobrindo os seis casos de uso, nome ambíguo, número existente nas duas Casas e proposição inexistente.
- Entrega 4: 30 a 50 casos no CI, com a rodada completa dividida em dias para caber na cota.
- Três verificações: ferramentas certas chamadas, fatos esperados na resposta (determinística) e, na entrega 4, nota de um LLM juiz para clareza.
- Os casos usam respostas gravadas das fontes, para o resultado não mudar com o tempo.
- O PR só é bloqueado por verificações determinísticas. O limite percentual vale para a rodada completa, porque num subconjunto de 10 casos um erro vale 10 pontos.
- PR vindo de fork não recebe os secrets: nele os evals com LLM são pulados.

**Observabilidade**

- Entrega 1: trace em log estruturado com pino, com o id da execução em cada linha.
- Entrega 2: o mesmo trace em `agent_runs` e `agent_steps`.
- Entrega 4: painel com perguntas por dia, latência p50 e p95, tokens, taxa de fallback e taxa de erro por ferramenta.

## Entregas

Cada entrega termina com algo que roda e pode ser mostrado.

| Entrega | Conteúdo | Pronto quando |
| --- | --- | --- |
| 1 — Agente mínimo | CI, ferramentas sobre os serviços atuais, loop com Groq e troca de modelo, rota com limites, chat e 10 evals | As seis perguntas de exemplo respondidas em produção, com fonte quando há fato |
| 2 — Busca semântica | Supabase, Drizzle, ingestão de proposições, embeddings, traces e teto diário no banco | Duas ingestões seguidas sem erro e busca por tema encontrando projetos sem a palavra exata |
| 3 — Failover | OpenRouter, roteador e circuit breaker | Teste que simula 429 no Groq e recebe resposta de outro provedor |
| 4 — Evals e polimento | 30 a 50 casos, LLM juiz, rodada no CI, painel, README em inglês e GIF da demo | Recrutador entende o projeto em 2 minutos lendo o README |

A carga inicial da entrega 2 fica para depois de 01/02/2027, já com a nova legislatura, e inclui a anterior.

## Entrega 1 em goals

Cada goal é um commit que compila e passa em `pnpm check`, com o diff aprovado antes. Sugestão de PRs: goal 1 sozinho; goals 2 a 5 juntos; goal 6 sozinho. Assim o chat só aparece quando o back está em produção.

**Pré-requisitos**

- Feito: PR [#6](https://github.com/matheusalecksander/app-monitoramento/pull/6), sem o qual "projetos deste ano" falhava na Câmara.
- Antes do goal 4: chave do Groq no `.env` local.
- Antes do merge do goal 5: outra chave do Groq no Railway, para poder revogar uma sem afetar a outra. A cota é a mesma para as duas.

### Goal 1 — CI

- **Muda:** workflow que roda `pnpm install --frozen-lockfile` e `pnpm check` em PR e em push na `main`, com permissões só de leitura. Node mínimo do repositório sobe de 20 para 22, exigido pelo AI SDK (produção já usa 24). Este PRD entra no repositório como `docs/PRD-agente.md`; na raiz, ele reprova no lint.
- **Arquivos:** `.github/workflows/ci.yml`, `package.json`, `README.md`, `docs/PRD-agente.md`.
- **Validação:** check verde no próprio PR; um erro de lint proposital, revertido antes do commit, deixa vermelho.

### Goal 2 — Consultas que faltam

- **Muda:** busca de proposição por sigla, número e ano nas duas Casas; votações do Plenário por proposição, com o voto de um parlamentar quando pedido.
- **Fontes confirmadas:** Câmara `/proposicoes?siglaTipo=&numero=&ano=` e `/proposicoes/{id}/votacoes`; Senado `/processo?sigla=&numero=&ano=` e `/votacao?codigoMateria=`.
- **Arquivos:** clientes em `clients/camara` e `clients/senado`, `servicos/proposicoes.ts`, `servicos/votacoes.ts`, `servicos/clientes.ts`, `docs/fontes.md`.
- **Testes:** número que existe nas duas Casas, em uma só e em nenhuma; votações de comissão descartadas; votação simbólica e secreta; parlamentar sem voto registrado; uma Casa fora do ar.
- **Validação:** PEC 45/2019 contra as APIs reais, nas duas Casas.

### Goal 3 — Ferramentas

- **Muda:** as seis ferramentas, cada uma com schema Zod, rótulo em português, chamada ao serviço, resultado resumido e lista de fontes. Ainda sem LLM.
- **Arquivos:** `apps/api/src/agente/ferramentas.ts` e testes.
- **A definir aqui:** votação e evento não têm link oficial no domínio atual. Confirmar se há página pública estável para cada um; se não houver, usar a página da proposição.
- **Testes:** argumento inválido, resultado vazio, corte com total informado, aviso de falha parcial, timeout, metodologia presente na presença e fonte em todo resultado com dados.
- **Validação:** cada ferramenta chamada uma vez contra as APIs reais.

### Goal 4 — Agente e evals

- **Muda:** loop de até 6 chamadas com streaming e orçamento de tokens, troca entre modelos do Groq em 429, instruções do sistema (neutralidade, recusa, ambiguidade, data de hoje em Brasília), coleta de fontes e `pnpm eval`.
- **Arquivos:** `apps/api/src/agente/agente.ts`, `apps/api/src/agente/instrucoes.ts`, `apps/api/evals/`, `config.ts`, `.env.example`, `docs/adr/0001` (AI SDK com loop próprio) e `docs/adr/0002` (primeira versão sem banco).
- **Dependências novas:** `ai` e `@ai-sdk/groq`.
- **Testes, com o modelo simulado do AI SDK:** resposta direta, uma e várias ferramentas, argumento inválido devolvido ao modelo, ferramenta inexistente, última chamada sem ferramentas, orçamento de tokens atingido, 429 com troca de modelo, todos os modelos sem cota, erro do provedor e cancelamento.
- **Validação:** os 10 evals com o Groq real, incluindo a qualidade do português e os tokens gastos por pergunta em cada modelo. Se 6 mil não bastarem, o orçamento é revisto aqui. O resultado é registrado, sem limite mínimo ainda.

### Goal 5 — Rota e proteção

- **Muda:** `POST /api/agent` com o contrato de SSE, limite por IP, teto diário global, trace em log e cancelamento quando o usuário fecha a página.
- **Regras:** pergunta de até 500 caracteres; histórico de até 6 mensagens, com tamanho limitado e só papéis de usuário e assistente; chamada de navegador vinda de outro site é recusada, porque hoje o CORS da API é aberto.
- **Teto diário:** conta chamadas e tokens de cada modelo, em memória. Zera quando o Railway dorme ou reinicia; a cota do próprio Groq é a última barreira até o banco chegar.
- **Arquivos:** `rotas/agente.ts`, `rotas/index.ts`, `app.ts`, `config.ts`, `docs/api.md`, `README.md`.
- **Testes:** sequência de eventos, entrada inválida, 429 por IP, teto de chamadas e de tokens atingidos, 503 sem chave, erro no meio do streaming, desconexão e log sem o texto da pergunta.
- **Validação:** `curl -N` local com o Groq real.

### Goal 6 — Chat

- **Muda:** página `/perguntar` com aviso de privacidade, perguntas sugeridas, progresso por ferramenta, resposta em streaming, fontes, erros com "tentar de novo" e aviso de servidor acordando.
- **Regras:** o texto do modelo é exibido sem HTML e sem links clicáveis; só as fontes viram link. Acessível por teclado e leitor de tela, no tema claro e no escuro, no celular primeiro.
- **Arquivos:** `apps/web/src/paginas/PaginaPerguntar.tsx`, cliente de SSE em `apps/web/src/api`, `App.tsx`, `layout/Layout.tsx`.
- **Testes:** fluxo completo, erro antes e durante o streaming, limite atingido, fontes e aviso.
- **Validação:** as seis perguntas de exemplo no navegador, em 375 px e no desktop; depois do deploy, as mesmas em produção.

## Riscos

| Risco | Mitigação |
| --- | --- |
| Cota gratuita esgota e a demo para | Limite por IP, teto global, resultados curtos das ferramentas, mensagem clara; failover na entrega 3 |
| Camadas gratuitas reduzem limites ou tiram modelos sem aviso | Modelo em configuração, evals detectam regressão |
| O crédito do Railway Free acaba e o Monitor inteiro sai do ar (a documentação atual fala em US$ 5 por mês) | Acompanhar o uso; ingestão fora do Railway; Hobby se precisar |
| Agente demora com cache frio | Progresso por ferramenta, perguntas sugeridas, timeout por ferramenta |
| Pergunta com dado sensível vai para o provedor | Aviso no chat, nada de texto em log ou banco |
| Modelo inventa fatos ou números | Respostas presas às ferramentas, links montados pelo código, casos de alucinação nos evals |
| Agendamento do GitHub é desligado após 60 dias sem atividade no repositório, e o Supabase pode pausar junto | Alerta quando não houver ingestão recente; reativar pelo GitHub |
| APIs da Câmara ou do Senado mudam ou ficam fora | Cache, retries e falha parcial já existentes |

## Decisões

| Questão | Decisão |
| --- | --- |
| Nome | Continua como parte do Monitor do Congresso |
| Repositório | Módulo em `apps/api`; pacote separado só se surgir outro consumidor |
| AI SDK ou do zero | AI SDK para normalizar os provedores; loop, roteador e circuit breaker próprios |
| Embeddings | Em aberto: a escolha anterior dependia do Gemini; decidir no começo da entrega 2, com até 2.000 dimensões |
| Limite dos evals | Definido depois da primeira rodada completa |
| Dados estruturados no banco | Não: os serviços atuais atendem; reavaliar se a latência a frio incomodar |

**Em aberto**

- [ ] Termos do Groq e do OpenRouter: conferir restrições de uso e de região antes de divulgar a demo. Os do Gemini gratuito não permitem atender o Espaço Econômico Europeu, a Suíça e o Reino Unido.
- [ ] Modelo de embeddings: definir antes da entrega 2.
- [ ] Modelo do Groq e teto diário: definir no goal 4, com a cota real mostrada no console.

## O que mudou nas revisões

- **Revisão 4:** orçamento de tokens por pergunta, teto diário também em tokens e troca entre modelos do Groq já na entrega 1, com os limites reais do console.
- **Revisão 3:** o Groq virou o provedor principal no lugar do Gemini, e o modelo de embeddings ficou em aberto.
- **Revisão 2**, itens abaixo:
- A primeira versão não usa banco: cinco tabelas saíram, e as ferramentas usam os serviços que já existem.
- Limite de uso, traces e evals básicos passaram para a primeira entrega; antes o chat ia ao ar sem proteção.
- O texto das perguntas não é mais gravado.
- Entraram regras para várias votações da mesma proposição, metodologia de presença, queda no meio do streaming e limite de passos.
- Os marcos M0 a M5 viraram quatro entregas.
