import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Voto } from '@/api';
import { distribuirCadeiras } from '@/componentes/cadeiras';
import { PlenarioDaVotacao, resumirPartidos } from '@/componentes/Plenario';
import { semPlacarNoTexto } from '@/paginas/votacoes/placarNoTexto';
import { renderizar } from '../util';

const voto = (id: string, nome: string, partido: string, v: string): Voto => ({
  parlamentar: { id, casa: 'camara', nome, partido, uf: 'SP', fotoUrl: null },
  voto: v,
  votoExplicado: null,
});
const votos = [
  voto('1', 'Ana Souza', 'ALFA', 'Não'),
  voto('2', 'Bruno Lima', 'BETA', 'Sim'),
  voto('3', 'Carla Alves', 'BETA', 'Sim'),
];
const placar = { sim: 2, nao: 1, abstencao: 0, outros: 0 };

describe('Plenário', () => {
  it.each([1, 2, 7, 73, 81, 491, 513])('distribui exatamente %i cadeiras, sem sobrepor', (n) => {
    const { cadeiras, raio } = distribuirCadeiras(n);
    expect(cadeiras).toHaveLength(n);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = cadeiras[i]!;
        const b = cadeiras[j]!;
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(raio * 2);
      }
    }
  });

  it('desenha uma cadeira por voto e mostra quem é ao passar por ela', () => {
    const { container } = renderizar(<PlenarioDaVotacao placar={placar} votos={votos} />);
    const cadeiras = container.querySelectorAll('path[data-i]');
    expect(cadeiras).toHaveLength(3);
    expect(container.querySelectorAll('.fill-voto-sim')).toHaveLength(2);
    fireEvent.pointerOver(cadeiras[0]!);
    expect(screen.getByRole('link', { name: 'Ana Souza' })).toHaveAttribute(
      'href',
      '/parlamentar/camara/1',
    );
  });

  it('destacar um partido troca os totais e apaga as outras cadeiras', async () => {
    const { container } = renderizar(
      <PlenarioDaVotacao placar={placar} votos={votos} porPartido />,
    );
    await userEvent.click(screen.getByRole('button', { name: /^BETA: 2 parlamentares/ }));
    const apagadas = [...container.querySelectorAll<SVGPathElement>('path[data-i]')].filter(
      (c) => c.style.opacity === '0.14',
    );
    expect(apagadas).toHaveLength(1);
    expect(screen.getByText('contra').previousSibling).toHaveTextContent('0');
  });

  it('sem votos (secreta), usa só os totais e não oferece partidos', () => {
    const { container } = renderizar(<PlenarioDaVotacao placar={placar} porPartido />);
    expect(container.querySelectorAll('path[data-i]')).toHaveLength(3);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('ordena os partidos do mais favorável ao mais contrário', () => {
    const a = (partido: string, grupo: 'sim' | 'nao') => ({ partido, grupo });
    const r = resumirPartidos([a('X', 'nao'), a('Y', 'sim'), a('Z', 'sim'), a('Z', 'nao')]);
    expect(r.map((p) => p.partido)).toEqual(['Y', 'Z', 'X']);
  });
});

it.each([
  ['Mantido o texto. Sim: 342; Não: 145; Abstenção: 3; Total: 490.', 'Mantido o texto.'],
  ['Aprovada a urgência para o PL 703/2022', 'Aprovada a urgência para o PL 703/2022'],
])('tira o placar da descrição: %s', (entrada, saida) => {
  expect(semPlacarNoTexto(entrada)).toBe(saida);
});
