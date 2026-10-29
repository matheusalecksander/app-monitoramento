import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeloVoto } from '@/componentes/SeloVoto';
import { SeloResultado } from '@/componentes/SeloResultado';

describe('SeloVoto', () => {
  it.each([
    ['Sim', 'Sim'],
    ['Não', 'Não'],
    ['Abstenção', 'Abstenção'],
    ['Obstrução', 'Obstrução'],
    ['Votou', 'Votou'],
    ['AP', 'Ausente'],
  ])('mostra o texto de "%s" junto com um ícone', (voto, texto) => {
    const { container } = render(<SeloVoto voto={voto} />);
    expect(screen.getByText(texto)).toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('Artigo 17 aparece como presidente da sessão', () => {
    render(<SeloVoto voto="Artigo 17" />);
    expect(screen.getByText('Presidente da sessão (não vota)')).toBeInTheDocument();
  });

  it('voto desconhecido aparece como veio, sem quebrar', () => {
    render(<SeloVoto voto="XYZ" />);
    expect(screen.getByText('XYZ')).toBeInTheDocument();
  });

  it('usa a explicação como dica', () => {
    render(<SeloVoto voto="Sim" explicacao="Votou a favor." />);
    expect(screen.getByText('Sim').closest('span')).toHaveAttribute('title', 'Votou a favor.');
  });
});

describe('SeloResultado', () => {
  it('indefinido vira "Resultado no detalhe"', () => {
    render(<SeloResultado resultado="indefinido" />);
    expect(screen.getByText('Resultado no detalhe')).toBeInTheDocument();
  });
  it('aprovada e rejeitada têm texto', () => {
    render(
      <>
        <SeloResultado resultado="aprovada" />
        <SeloResultado resultado="rejeitada" />
      </>,
    );
    expect(screen.getByText('Aprovada')).toBeInTheDocument();
    expect(screen.getByText('Rejeitada')).toBeInTheDocument();
  });
});
