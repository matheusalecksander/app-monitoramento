import { Route, Routes } from 'react-router-dom';
import { Layout } from './layout/Layout';
import { PaginaAgenda } from './paginas/PaginaAgenda';
import { PaginaDetalheProposicao } from './paginas/PaginaDetalheProposicao';
import { PaginaDetalheVotacao } from './paginas/PaginaDetalheVotacao';
import { PaginaGlossario } from './paginas/PaginaGlossario';
import { PaginaInicial } from './paginas/PaginaInicial';
import { PaginaNaoEncontrada } from './paginas/PaginaNaoEncontrada';
import { PaginaParlamentar } from './paginas/PaginaParlamentar';
import { PaginaProposicoes } from './paginas/PaginaProposicoes';
import { PaginaVotacoes } from './paginas/PaginaVotacoes';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<PaginaInicial />} />
        <Route path="parlamentar/:casa/:id" element={<PaginaParlamentar />} />
        <Route path="votacoes" element={<PaginaVotacoes />} />
        <Route path="votacoes/:casa/:id" element={<PaginaDetalheVotacao />} />
        <Route path="agenda" element={<PaginaAgenda />} />
        <Route path="proposicoes" element={<PaginaProposicoes />} />
        <Route path="proposicoes/:casa/:id" element={<PaginaDetalheProposicao />} />
        <Route path="glossario" element={<PaginaGlossario />} />
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Route>
    </Routes>
  );
}
