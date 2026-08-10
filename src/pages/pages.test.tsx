import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import App from '../App';
import i18n from '../i18n';
import CertificateCard from '../components/CertificateCard';
import type { Certificate } from '../content/types';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('pages', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt');
  });

  it('Home renders identity from Lattes data and a featured project', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: 'Cassio Vitor Duvoisin', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('DUVOISIN, C. V.')).toBeInTheDocument();
    expect(screen.getByText('MasterMind')).toBeInTheDocument();
    // Education from the parsed Lattes CV (appears in the hero card + detail section)
    expect(screen.getAllByText('Universidade Federal de Santa Catarina').length).toBeGreaterThan(0);
  });

  it('Projetos renders curated featured projects', () => {
    renderAt('/projetos');
    expect(screen.getByText('Telemetria EFICEM')).toBeInTheDocument();
    expect(screen.getByText('MasterMind')).toBeInTheDocument();
  });

  it('Publicações renders the empty state when there are none', () => {
    renderAt('/publicacoes');
    expect(screen.getByText(/nenhuma publica/i)).toBeInTheDocument();
  });

  it('Certificados renders the certificate grid', () => {
    renderAt('/certificados');
    expect(screen.getByRole('heading', { name: /demibav/i })).toBeInTheDocument();
    expect(screen.getByText(/BOTCEM/)).toBeInTheDocument();
  });

  it('Currículo renders the page and download action', async () => {
    renderAt('/curriculo');
    expect(screen.getByRole('heading', { level: 1, name: /currículo/i })).toBeInTheDocument();
    expect(await screen.findByText(/baixar pdf/i)).toBeInTheDocument();
  });
});

describe('CertificateCard', () => {
  const cert: Certificate = {
    id: 'c1',
    title: { pt: 'Curso de Teste', en: 'Test Course' },
    issuer: 'Instituição X',
    date: '2024-05',
    file: 'certificates/test.pdf',
    tags: ['programacao'],
  };

  it('invokes onOpen when the card is activated', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<CertificateCard certificate={cert} onOpen={onOpen} />);
    await user.click(screen.getByRole('button', { name: /ver certificado.*curso de teste/i }));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
