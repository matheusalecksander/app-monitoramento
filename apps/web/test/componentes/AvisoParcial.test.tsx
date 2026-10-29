import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AvisoParcial } from '@/componentes/AvisoParcial';

const aviso = {
  casa: 'senado' as const,
  fonte: 'Senado Federal',
  mensagem: 'Não foi possível consultar Senado Federal agora.',
};

describe('AvisoParcial', () => {
  it('mostra a mensagem do BFF e chama "Tentar de novo"', async () => {
    const tentar = vi.fn();
    render(<AvisoParcial avisos={[aviso]} aoTentarDeNovo={tentar} />);
    expect(screen.getByText(aviso.mensagem)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(tentar).toHaveBeenCalledOnce();
  });

  it('não renderiza nada sem avisos', () => {
    const { container } = render(<AvisoParcial avisos={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
