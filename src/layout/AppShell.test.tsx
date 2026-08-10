import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, it, expect } from 'vitest';
import App from '../App';
import i18n from '../i18n';

function renderApp() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  );
}

describe('AppShell interactions', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt');
    document.documentElement.classList.remove('dark');
  });

  it('switches language between PT and EN', async () => {
    const user = userEvent.setup();
    renderApp();
    // PT nav label
    expect(screen.getByRole('link', { name: 'Início' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /idioma|language/i }));
    // EN nav label after switch
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
  });

  it('toggles the theme attribute on <html>', async () => {
    const user = userEvent.setup();
    renderApp();
    const toggle = screen.getByRole('button', { name: /tema|theme/i });
    const before = document.documentElement.classList.contains('dark');
    await user.click(toggle);
    expect(document.documentElement.classList.contains('dark')).not.toBe(before);
  });
});
