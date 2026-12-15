# Design — Monitor do Congresso

Arquivo de design: `design/monitor-congresso.pen` (abrir no Pencil). A folha "Design System" tem tokens e componentes. Telas mobile (390px) `M1` a `M17` em uma fileira; telas desktop (1280px) `D1` a `D5` abaixo. Todos os textos estão em português, sem sigla sem explicação. Nomes, partidos (ALFA, BETA, GAMA, DELTA, ÔMEGA) e dados são fictícios.

> O visual atual (cores, fonte, faixa do topo, plenário e tema escuro) está descrito abaixo e em `apps/web/src/tema.css`. O arquivo `.pen` ainda mostra o visual anterior; os fluxos e textos dele continuam valendo.

## Tokens e temas

A fonte da verdade é `apps/web/src/tema.css`: tema claro em `@theme`, escuro em `[data-tema='escuro']`.

- **Faixa do topo** (`.noite`, fundo `faixa`): ameixa escuro e pouco saturado nos dois temas, sempre com os tokens escuros. Roxo vivo só em detalhes (botão, link, item ativo): em área grande, ele disputa atenção com as cadeiras. Leva o título, o filtro de Casa e o destaque da página.
- **Cores**: família do ipê-roxo, com orquídea clara nas ações do escuro e da faixa e roxo vivo nas do claro. Não usar amarelo como cor de marca: roxo com amarelo lembra as cores de um partido. Câmara é verde e Senado é azul-violeta. Sim é verde, Não é vermelho, Abstenção é amarelo e Obstrução é laranja.
- **Tipografia**: títulos, números e siglas de destaque em Unbounded (utilitário `numero`), pelas curvas largas que lembram as cúpulas; texto em Archivo.
- **Raios**: pequeno (`sm`) em controles, médio (`md`) em painéis, pílula só em etiquetas e atalhos.
- **Escolha do tema**: segue o sistema até a pessoa usar o botão do topo; depois vale a escolha salva em `monitor.tema`. Um script em `index.html` aplica o tema antes da primeira pintura.

**Contraste.** `pnpm --filter @monitor/web contraste` e `test/contraste.test.ts` conferem os pares dos dois temas e da faixa (4,5:1 em texto, 3:1 em contornos e barras). Se surgir um par novo, acrescente em `scripts/contraste.mjs`. `border` é só divisor; contorno de campo ou botão usa `border-forte`. Cor nunca é a única pista: voto, resultado e Casa sempre têm texto e ícone.

- **Listas**: abertas, separadas por fio, com hora, resultado ou número do projeto em destaque. Painel com fundo só para explicação ou resumo.

**Plenário** (`PlenarioDaVotacao`). Uma cadeira por parlamentar, com o placar no vão do arco; ausentes aparecem apagados. Os lugares não são os reais.

- Agrupado por voto: Sim à esquerda, Não à direita. Agrupado por partido: do mais favorável ao mais contrário.
- Passar o mouse ou tocar mostra quem votou; clicar com o mouse abre o perfil. Escolher um partido apaga os outros e troca o placar pelo do partido. Esses controles ficam só no detalhe da votação.
- Na Início aparece a última votação com placar da Casa filtrada, entre as 50 mais recentes dos últimos 30 dias. Na lista da Câmara, ela é reconhecida pelos totais escritos na descrição (`placarNoTexto.ts`). Sem nenhuma, as cadeiras ficam apagadas.
- O desenho é oculto para leitor de tela: o placar está em texto, e a lista de votos traz os mesmos dados.

## Componentes e estados

| Componente | Estados / variantes |
| --- | --- |
| Card | padrão; clicável (foco com contorno 2px `primary`, deslocado 2px); carregando (skeleton) |
| Chip de casa | Câmara, Senado (ícone + nome) |
| Selo de resultado | Aprovada, Rejeitada, "Resultado no detalhe" (quando `aprovacao` vem nulo) |
| Selo de voto | Sim, Não, Abstenção, Obstrução, Ausente, Votou (secreta), Liberou (orientação), Artigo 17 (neutro, ver pendências) |
| Etiqueta de tipo de votação | nominal, simbólica, secreta (contorno, ícone + texto) |
| Barra de placar | 4 segmentos + legenda "Sim 312"; omitida na simbólica; segmento zerado some |
| Termo do glossário | repouso (azul, sublinhado, ícone "?"); foco/toque abre tooltip; tooltip tem termo, explicação curta e link "Ver no glossário" |
| Abas | ativa (azul, barra de 3px), inativa; navegáveis por setas; `role="tablist"` |
| Filtro de casa | Ambos, Câmara, Senado (selecionado = fundo de destaque + check); persiste entre telas |
| Botão compartilhar | padrão; sucesso ("Link copiado") quando cai no fallback |
| Botão primário / secundário | repouso, foco, desabilitado, carregando |
| Rodapé de fonte | "Fonte: Câmara dos Deputados — Dados Abertos · Atualizado em dd/mm/aaaa, 14h32" em todo bloco de dados; nas telas com as duas Casas, cita as duas |
| Aviso | informativo/alerta (simbólica, secreta, método do Senado) |
| Aviso parcial | discreto, com faixa lateral cinza, ícone de info e "Tentar de novo"; aparece no topo da lista quando `avisos` vem preenchido |
| Linha do tempo | etapa passada (ponto vazado), etapa atual (ponto cheio + etiqueta "Agora") |
| Skeleton, vazio, erro | ver telas `M15`, `M16`, `M17` |

## Decisões de UX

**Termos técnicos.** Três camadas: (1) escrever por extenso na primeira menção ("Projeto de Lei (PL)", "Proposta de Emenda à Constituição (PEC)"); (2) componente "termo do glossário" ao lado de todo termo que sobrar (PL, ementa, tramitação, regime de urgência, votação simbólica, sessão deliberativa), que abre um tooltip de uma frase; (3) link para `/glossario`. O tooltip abre por toque, foco e hover, e fecha com Esc. No celular o toque abre e outro toque fecha. A "Situação atual" do projeto traz uma frase "Na prática:" explicando o que significa. O resumo do projeto usa só dados oficiais e diz isso.

**Duas metodologias de presença.** O perfil muda de forma conforme a Casa, de propósito, para não sugerir comparação.
- Câmara: rótulo "Presença em sessões do Plenário", "92%", frase "Registrou presença em 23 de 25 sessões deliberativas", lista das sessões e bloco "Como calculamos". O texto diz que licenças e afastamentos não são descontados.
- Senado: rótulo "Indicador de presença em votações nominais", barra de três partes (votou / ausência justificada / ausente), com atividade parlamentar (AP) e missão oficial (MIS) explicadas como justificadas, licenças e afastamentos listados como "fora da conta", e um aviso de que não é a frequência oficial.
  - Fórmula (decisão de produto, igual à da API): `percentual = presenças ÷ sessões consideradas`. As ausências justificadas (AP e MIS) ficam no total e **contam como falta**, mas aparecem separadas na barra e na legenda. Só licenças e afastamentos saem do total. Exemplo: 31 votou + 2 justificadas + 2 ausentes = 35 sessões consideradas, então 31 de 35 = 88,6%. A tela mostra o `percentual` da API (uma casa decimal), sem recalcular.
- Os dois blocos "Como calculamos" ficam abertos por padrão e dizem para não comparar os percentuais das duas Casas. O campo `metodologia` da API alimenta esse texto.

**Votação simbólica, secreta, nominal.** O detalhe usa `tipoVotacao`.
- Nominal: placar, orientação dos partidos (só Câmara), tabela filtrável (busca, partido, UF, voto).
- Simbólica: selo de resultado + aviso "Votação simbólica: não há registro de como cada parlamentar votou." + card "O que é votação simbólica?". Sem placar nem tabela.
- Secreta (Senado): aviso de que só se sabe quem votou; placar com os totais oficiais, se existirem; lista com selo "Votou" no lugar do voto. Sem filtro por voto.
- O Senado não publica orientação de partido: a seção "Como cada partido orientou" é omitida (não mostrar vazia).

**Listas de votação sem placar.** Na Câmara a lista não traz placar nem tipo. O card mostra data, título, selo de resultado (ou "Resultado no detalhe" quando nulo) e o link "Ver placar e votos", e a lista tem um aviso fixo explicando isso. Não inventamos placar nem etiqueta de tipo para a Câmara. No Senado, onde só há votações nominais e secretas, o card mostra a etiqueta do tipo. O placar só aparece no detalhe. Evitar buscar o detalhe de cada item da lista (custo de requisições).

**Falha parcial.** Se `avisos` vier preenchido, a lista mostra os dados de uma Casa e o aviso parcial discreto no topo. Se as duas falharem (502), erro de página com "Tentar de novo" e a hora da última atualização com sucesso.

**Outros.** Mobile first, barra de navegação fixa embaixo (5 itens) e menu no topo no desktop. Foto do parlamentar com iniciais como alternativa. O texto alternativo da foto é "Foto de [nome]". Carregando usa skeleton com `aria-busy` e texto "Carregando". Datas no formato dd/mm/aaaa. Botão "Compartilhar" em todas as páginas (Web Share API, senão copiar link).

## Navegação

```
/                          Início ── busca de parlamentar (campo no topo; resultados em /?busca=…)
 ├─ card de parlamentar ──> /parlamentar/:casa/:id   (abas Presença | Votos | Projetos, via ?aba=)
 │                              ├─ voto na aba Votos ──> /votacoes/:casa/:id
 │                              └─ projeto na aba Projetos ──> /proposicoes/:casa/:id
 ├─ "Ver agenda" ──> /agenda ── item de pauta ──> /proposicoes/:casa/:id
 ├─ "Ver todas" votações ──> /votacoes ── card ──> /votacoes/:casa/:id
 │                                          ├─ parlamentar na tabela ──> /parlamentar/:casa/:id
 │                                          └─ "Veja o projeto" ──> /proposicoes/:casa/:id
 ├─ "Ver todos" projetos ──> /proposicoes ── card ──> /proposicoes/:casa/:id
 │                                              └─ autor ──> /parlamentar/:casa/:id
 └─ qualquer termo técnico ──> /glossario (ou tooltip)
```

Mobile: barra inferior com Início, Votações, Agenda, Projetos, Glossário. Desktop: mesmos cinco itens no topo e busca de parlamentar sempre visível. Detalhes mostram "voltar" no mobile e migalhas no desktop. Filtro de casa (Ambos, Câmara, Senado) vale em Início, Votações, Agenda e Projetos e vira o parâmetro `casa`; a última escolha também fica guardada no navegador e é reaplicada quando o app abre numa dessas telas sem `casa` na URL.

## Pendências de produto

- Busca de parlamentar (decidido): não existe rota `/parlamentares`; os resultados aparecem na própria Início, com `/?busca=termo` na URL.
- Percentual do Senado (decidido): segue a fórmula da API; as ausências justificadas (AP e MIS) ficam no total e contam como falta, mas aparecem separadas (ver "Duas metodologias de presença").
- Voto "Artigo 17" da Câmara (decidido): selo neutro com o texto "Presidente da sessão (não vota)" e termo no glossário.
- Placar de votação secreta no Senado: mostrar só se o Senado informar os totais.
- Fotos reais dos parlamentares: o desenho usa iniciais; definir o tratamento quando a imagem falha.
