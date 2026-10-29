import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Abas } from '@/componentes/Abas';
import { AvatarParlamentar } from '@/componentes/AvatarParlamentar';
import { BarraPlacar } from '@/componentes/BarraPlacar';

function Exemplo() {
  const [ativa, setAtiva] = useState('presenca');
  return (
    <Abas
      rotulo="Seções do perfil"
      ativa={ativa}
      aoMudar={setAtiva}
      abas={[
        { id: 'presenca', rotulo: 'Presença' },
        { id: 'votos', rotulo: 'Votos' },
        { id: 'projetos', rotulo: 'Projetos' },
      ]}
    >
      <p>Conteúdo de {ativa}</p>
    </Abas>
  );
}

describe('Abas', () => {
  it('navega com as setas, Home e End', async () => {
    const user = userEvent.setup();
    render(<Exemplo />);
    const abas = screen.getAllByRole('tab');
    expect(abas[0]).toHaveAttribute('aria-selected', 'true');
    abas[0]!.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Votos' })).toHaveFocus();
    expect(screen.getByText('Conteúdo de votos')).toBeInTheDocument();
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Projetos' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Presença' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'aba-presenca');
  });
});

describe('AvatarParlamentar', () => {
  it('mostra a foto com texto alternativo e cai nas iniciais se ela falhar', () => {
    render(<AvatarParlamentar nome="Maria da Silva" fotoUrl="https://x.test/f.jpg" />);
    const img = screen.getByAltText('Foto de Maria da Silva');
    fireEvent.error(img);
    expect(screen.queryByAltText('Foto de Maria da Silva')).toBeNull();
    expect(screen.getByText('MS')).toBeInTheDocument();
  });
  it('sem foto já mostra as iniciais', () => {
    render(<AvatarParlamentar nome="Zé" fotoUrl={null} />);
    expect(screen.getByText('Z')).toBeInTheDocument();
  });
});

describe('BarraPlacar', () => {
  it('tem legenda de texto e omite segmento zerado', () => {
    render(<BarraPlacar placar={{ sim: 312, nao: 150, abstencao: 0, outros: 4 }} />);
    expect(screen.getByText('Sim 312')).toBeInTheDocument();
    expect(screen.getByText('Não 150')).toBeInTheDocument();
    expect(screen.queryByText(/Abstenção 0/)).toBeNull();
    expect(screen.getByRole('img')).toHaveAccessibleName(/Sim 312, Não 150, Abstenção 0, Outros 4/);
  });
});
