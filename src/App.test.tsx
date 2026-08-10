import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import App from './App';
import './i18n';

describe('App', () => {
  it('renders the nav brand and links on the home route', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /cassio duvoisin/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /idioma|language/i })).toBeInTheDocument();
  });

  it('renders the 404 page for an unknown route', () => {
    render(
      <MemoryRouter initialEntries={['/nao-existe']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByText('404')).toBeInTheDocument();
  });
});
