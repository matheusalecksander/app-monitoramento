import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BotaoCompartilhar } from '@/componentes/BotaoCompartilhar';

afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
});

describe('BotaoCompartilhar', () => {
  it('usa a Web Share API quando existe', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    render(<BotaoCompartilhar titulo="Votação" url="https://x.test/votacoes/camara/1" />);
    await userEvent.click(screen.getByRole('button', { name: /compartilhar/i }));
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Votação', url: 'https://x.test/votacoes/camara/1' }),
    );
    expect(screen.queryByText('Link copiado')).toBeNull();
  });

  it('sem Web Share, copia o link e mostra "Link copiado"', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    render(<BotaoCompartilhar url="https://x.test/agenda" />);
    await user.click(screen.getByRole('button', { name: /compartilhar/i }));
    expect(copiar).toHaveBeenCalledWith('https://x.test/agenda');
    expect(await screen.findByText('Link copiado')).toBeInTheDocument();
  });

  it('se o compartilhamento falhar (não for cancelamento), cai na cópia', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(new DOMException('x', 'NotAllowedError')),
      configurable: true,
    });
    const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    render(<BotaoCompartilhar url="https://x.test/a" />);
    await user.click(screen.getByRole('button', { name: /compartilhar/i }));
    expect(copiar).toHaveBeenCalled();
    expect(await screen.findByText('Link copiado')).toBeInTheDocument();
  });

  it('cancelar o compartilhamento não copia nem avisa', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(new DOMException('x', 'AbortError')),
      configurable: true,
    });
    const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    render(<BotaoCompartilhar url="https://x.test/a" />);
    await user.click(screen.getByRole('button', { name: /compartilhar/i }));
    expect(copiar).not.toHaveBeenCalled();
    expect(screen.queryByText('Link copiado')).toBeNull();
  });
});
