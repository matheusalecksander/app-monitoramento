# Design — Monitor do Congresso

Arquivo de design: `design/monitor-congresso.pen` (abrir no Pencil). A folha "Design System" tem tokens e componentes. Telas mobile (390px) `M1` a `M17` em uma fileira; telas desktop (1280px) `D1` a `D5` abaixo. Todos os textos estão em português, sem sigla sem explicação. Nomes, partidos (ALFA, BETA, GAMA, DELTA, ÔMEGA) e dados são fictícios.

## Tokens (tema do Tailwind)

```js
// tailwind.config / @theme
colors: {
  bg: '#F6F6F2', surface: '#FFFFFF', border: '#D6D4CC',
  text: '#1B1F23', 'text-muted': '#4B5563',
  primary: '#1D4ED8', 'primary-soft': '#E8EEFC', 'on-primary': '#FFFFFF',
  camara: { fg: '#115E59', bg: '#DDF3F0' },
  senado: { fg: '#5B21B6', bg: '#EDE9FE' },
  aprovada: { fg: '#166534', bg: '#DCFCE7' },
  rejeitada: { fg: '#991B1B', bg: '#FEE2E2' },
  neutro: { fg: '#374151', bg: '#E5E7EB' },        // "resultado no detalhe", ausente, liberou
  aviso: { fg: '#7C2D12', bg: '#FFF7E6' },
  voto: {                                          // barra do placar | texto do selo | fundo do selo
    sim: '#16A34A',  'sim-fg': '#166534',  'sim-bg': '#DCFCE7',
    nao: '#DC2626',  'nao-fg': '#991B1B',  'nao-bg': '#FEE2E2',
    abs: '#B45309',  'abs-fg': '#854D0E',  'abs-bg': '#FEF3C7',
    obs: '#EA580C',  'obs-fg': '#9A3412',  'obs-bg': '#FFEDD5',
    aus: '#6B7280',  'aus-fg': '#374151',  'aus-bg': '#E5E7EB',
    'secreto-fg': '#1E3A8A', 'secreto-bg': '#DBEAFE',
  },
}
fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }
spacing: 1=4px, 2=8, 3=12, 4=16, 5=24, 6=32, 7=48
borderRadius: sm=8px, md=12px, pill=999px
```

Tipografia (Inter): título de página 28/34 bold (36–40 no desktop); título de seção 20/26 bold; título de card 17/24 semibold; corpo 16/24; apoio 14/20; legenda e selos 13/18 semibold. Nada abaixo de 12px (só rótulo da barra de navegação e contagem do dia).

Contraste: todo par texto/fundo dos selos e botões tem 4,5:1 ou mais. Conferido por script (fórmula WCAG de luminância relativa): `pnpm --filter @monitor/web contraste`, e também como teste automático (`apps/web/test/contraste.test.ts`), que falha se algum token novo ou alterado ficar abaixo do mínimo. Resultado em 29/10/2026: todos os pares de texto e de barra do desenho passaram sem ajuste de cor (menor razão: barra `voto.sim` sobre branco, 3,30:1, com o mínimo de 3:1). Um ajuste foi necessário, ver abaixo. As cores de barra do placar (`voto.sim` etc.) têm 3:1 ou mais sobre branco e sempre vêm com legenda de texto e ícone. Cor nunca é a única pista: Sim = check, Não = x, Abstenção = traço, Obstrução = proibido, Ausente = usuário riscado, Votou (secreta) = olho riscado, Aprovada = círculo com check, Rejeitada = círculo com x, sem resultado = círculo com interrogação, Câmara/Senado sempre com nome escrito.

### Ajustes de contraste (29/10/2026)

- **Novo token `border-forte` (`#80858E`)**: o `border` (`#D6D4CC`) tem só 1,37:1 sobre o fundo e serve apenas como divisor decorativo (linha entre blocos, borda de cartão). Contorno que identifica um componente (campo de busca, botão secundário, etiqueta de tipo, aba/filtro não selecionado) precisa de 3:1 (WCAG 1.4.11) e usa `border-forte`: 3,42:1 sobre o fundo e 3,71:1 sobre branco.
- Os demais pares ficaram como no desenho. Razões medidas: texto 15,3:1; texto de apoio 7,0:1; azul primário sobre fundo 6,2:1; botão primário 6,7:1; selos entre 6,2:1 e 8,5:1; barras do placar entre 3,30:1 (Sim) e 5,02:1 (Abstenção).
- Sempre que um token de cor mudar, edite `apps/web/src/tema.css` e, se surgir um par novo texto/fundo, acrescente-o em `apps/web/scripts/contraste.mjs`.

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
| Filtro de casa | Ambos, Câmara, Senado (selecionado = fundo azul + check); persiste entre telas |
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

**Listas de votação sem placar.** Na Câmara a lista não traz placar nem tipo. O card mostra data, título, selo de resultado (ou "Resultado no detalhe" quando nulo) e o link "Ver placar e votos →", e a lista tem um aviso fixo explicando isso. Não inventamos placar nem etiqueta de tipo para a Câmara. No Senado, onde só há votações nominais e secretas, o card mostra a etiqueta do tipo. O placar só aparece no detalhe. Evitar buscar o detalhe de cada item da lista (custo de requisições).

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
- Tema escuro fica fora do MVP.
