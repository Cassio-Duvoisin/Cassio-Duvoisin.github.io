import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach } from 'vitest';
import KnowledgeGraph from './KnowledgeGraph';
import i18n from '../i18n';

describe('KnowledgeGraph (circle-packing)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt');
  });

  function renderGraph() {
    return render(
      <MemoryRouter>
        <KnowledgeGraph />
      </MemoryRouter>,
    );
  }

  it('renders nested circles and the area legend', () => {
    const { container } = renderGraph();
    expect(container.querySelectorAll('svg[role="img"] circle').length).toBeGreaterThan(5);
    expect(screen.getByRole('img', { name: /mapa de conhecimento/i })).toBeInTheDocument();
    // "Eletrônica" appears as an SVG label/title and in the legend — at least one node.
    expect(screen.getAllByText('Eletrônica').length).toBeGreaterThan(0);
  });

  it('shows item details when a leaf circle is clicked', () => {
    const { container } = renderGraph();
    const title = [...container.querySelectorAll('title')].find(
      (el) => el.textContent === 'MasterMind',
    );
    expect(title, 'MasterMind leaf circle should exist').toBeTruthy();
    const circle = title!.closest('circle')!;
    fireEvent.click(circle);
    expect(screen.getByText('Projeto')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ver/i })).toBeInTheDocument();
  });
});
