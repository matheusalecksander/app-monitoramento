import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { TermoGlossario } from '@/componentes/TermoGlossario';
import { renderizar } from '../util';

describe('TermoGlossario', () => {
  it('abre ao focar com o teclado, liga a explicação ao botão e fecha com Esc', async () => {
    const user = userEvent.setup();
    renderizar(
      <p>
        O projeto tem <TermoGlossario termo="ementa" />.
      </p>,
    );
    const botao = screen.getByRole('button', { name: /ementa/i });
    const tooltip = screen.getByRole('tooltip', { hidden: true });
    expect(tooltip).not.toBeVisible();
    expect(botao).toHaveAccessibleDescription(/resumo oficial/i);

    await user.tab();
    expect(botao).toHaveFocus();
    expect(tooltip).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ver no glossário' })).toHaveAttribute(
      'href',
      '/glossario#ementa',
    );

    await user.keyboard('{Escape}');
    expect(tooltip).not.toBeVisible();
  });

  it('o link do tooltip é alcançável pelo teclado sem fechar', async () => {
    const user = userEvent.setup();
    renderizar(<TermoGlossario termo="pl">PL</TermoGlossario>);
    await user.tab();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Ver no glossário' })).toHaveFocus();
    expect(screen.getByRole('tooltip')).toBeVisible();
  });

  it('o clique alterna (toque abre, outro toque fecha)', async () => {
    renderizar(<TermoGlossario termo="tramitacao" />);
    const botao = screen.getByRole('button', { name: /tramitação/i });
    fireEvent.click(botao);
    expect(screen.getByRole('tooltip')).toBeVisible();
    fireEvent.click(botao);
    expect(screen.getByRole('tooltip', { hidden: true })).not.toBeVisible();
  });

  it('termo desconhecido vira texto simples', () => {
    renderizar(<TermoGlossario termo="nao-existe">texto</TermoGlossario>);
    expect(screen.getByText('texto')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
