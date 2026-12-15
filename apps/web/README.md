# Front (apps/web)

React + Vite + TypeScript + Tailwind v4 + React Router + TanStack Query. Visual: `docs/design.md`.

## Onde fica cada coisa

| Pasta                   | O que tem                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `src/tema.css`          | Tokens do tema (cores, fontes, raios, tipografia), claro e escuro                           |
| `src/api/`              | `apiGet`, `ErroDaApi`, tipos das respostas e um hook por recurso. Importe tudo de `@/api`   |
| `src/componentes/`      | Componentes compartilhados (um arquivo cada) e cartões de domínio (`Cartao*`)               |
| `src/glossario/`        | `termos.ts`: dicionário único (tooltips e página `/glossario`)                              |
| `src/casa/`             | `useFiltroCasa`: filtro Ambos/Câmara/Senado (`?casa=` + localStorage)                       |
| `src/layout/`           | Cabeçalho, busca, navegação do topo (desktop) e barra inferior (mobile)                     |
| `src/paginas/`          | Uma página por arquivo. Placeholders podem ser trocados por inteiro sem conflito            |
| `src/util/`             | `formatar.ts` (datas dd/mm/aaaa sem fuso, iniciais) e `casas.ts` (nomes e fontes das Casas) |
| `test/`                 | Vitest + Testing Library + jsdom. `test/util.tsx` tem `renderizar` e `mockarApi` (fetch)    |
| `scripts/contraste.mjs` | Confere por cálculo (WCAG) os pares do tema: `pnpm --filter @monitor/web contraste`         |

Aliases: `@/` aponta para `src/`; `@dominio` aponta para `apps/api/src/dominio/tipos.ts` (só tipos, por
`import type`, sem cópia: o que o BFF devolve e o que o front espera não divergem).

## Receita de uma página

```tsx
const { casaApi, comCasaAtual } = useFiltroCasa();      // filtro global; comCasaAtual('/x') mantém ?casa=
const consulta = useVotacoes({ casa: casaApi, limite: 20 });
return (
  <Pagina titulo="Votações" descricao="..." naFaixa={<FiltroCasa />}> {/* h1 + Compartilhar + document.title */}
    <EstadoConsulta consulta={consulta}>                 {/* skeleton, erro com "Tentar de novo" */}
      {({ itens, avisos }) => (
        <>
          <AvisoParcial avisos={avisos} aoTentarDeNovo={() => void consulta.refetch()} />
          {itens.length === 0 ? <EstadoVazio titulo="..." /> : itens.map(...)}
          <RodapeFonte casas={casasQueResponderam(casaApi, avisos)} atualizadoEm={consulta.dataUpdatedAt} />
        </>
      )}
    </EstadoConsulta>
  </Pagina>
);
```

Regras: dentro de um link (`CardLink`, `LinhaLink`) não ponha botão nem `TermoGlossario` (use o texto por extenso, como em
`CartaoProposicao`); termo técnico em texto corrido usa `<TermoGlossario termo="ementa" />`; aba ativa
vai em `?aba=`; todo voto passa por `SeloVoto` e todo resultado por `SeloResultado`.
