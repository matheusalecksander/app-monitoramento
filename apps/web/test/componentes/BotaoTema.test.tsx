import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { BotaoTema } from '@/componentes/BotaoTema';

it('alterna o tema e guarda a escolha', async () => {
  document.documentElement.dataset.tema = 'claro';
  render(<BotaoTema />);
  await userEvent.click(screen.getByRole('button', { name: 'Usar tema escuro' }));
  expect(document.documentElement.dataset.tema).toBe('escuro');
  expect(window.localStorage.getItem('monitor.tema')).toBe('escuro');
  await userEvent.click(screen.getByRole('button', { name: 'Usar tema claro' }));
  expect(document.documentElement.dataset.tema).toBe('claro');
});
