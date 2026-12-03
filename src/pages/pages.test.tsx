import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import App from '../App';
import i18n from '../i18n';
import CertificateCard from '../components/CertificateCard';
import WorkCard from '../components/WorkCard';
import ProjectCard from '../components/ProjectCard';
import PublicationItem from '../components/PublicationItem';
import type { Certificate, Publication, Work } from '../content/types';
import type { EnrichedProject } from '../lib/projects';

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
    expect(
      screen.getByRole('heading', { name: 'Cassio Vitor Duvoisin', level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText('DUVOISIN, C. V.')).toBeInTheDocument();
    expect(screen.getByText('MasterMind')).toBeInTheDocument();
    // Education from the parsed Lattes CV (appears in the hero card + detail section)
    expect(screen.getAllByText('Universidade Federal de Santa Catarina').length).toBeGreaterThan(0);
    // Languages come from profile.json, with the hand-written levels
    expect(screen.getByText('Básico (J.TEST E-F)')).toBeInTheDocument();
  });

  it('Projetos renders curated featured projects', () => {
    renderAt('/projetos');
    expect(screen.getByText('Telemetria EFICEM')).toBeInTheDocument();
    expect(screen.getByText('MasterMind')).toBeInTheDocument();
  });

  it('Publicações groups the real content by genre, patents last', () => {
    renderAt('/publicacoes');
    const groups = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent ?? '');
    expect(groups).toContain('Artigos');
    expect(groups).toContain('Livros');
    expect(groups).toContain('Monografias');
    expect(groups).toContain('Patentes');
    expect(groups.indexOf('Patentes')).toBe(groups.length - 1);
  });

  it('Publicações links a publication to its readable PDF in Trabalhos', () => {
    renderAt('/publicacoes');
    expect(screen.getAllByRole('link', { name: /ler o pdf em trabalhos/i }).length).toBe(2);
  });

  it('Projetos renders the Trabalhos section with the thesis', () => {
    renderAt('/projetos');
    expect(screen.getByRole('heading', { name: 'Trabalhos' })).toBeInTheDocument();
    expect(screen.getByText('TCC')).toBeInTheDocument();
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

  it('Currículo defaults to the PDF matching the UI language', async () => {
    renderAt('/curriculo');
    const download = await screen.findByText(/baixar pdf/i);
    expect(download).toHaveAttribute('href', expect.stringContaining('curriculo-pt.pdf'));
    expect(screen.getByRole('button', { name: 'Português' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('Currículo switches the PDF version without changing the UI language', async () => {
    const user = userEvent.setup();
    renderAt('/curriculo');
    await screen.findByText(/baixar pdf/i);
    await user.click(screen.getByRole('button', { name: 'Inglês' }));

    const download = await screen.findByText(/baixar pdf/i);
    expect(download).toHaveAttribute('href', expect.stringContaining('curriculo-en.pdf'));
    // The interface itself stays in Portuguese — only the document changed.
    expect(screen.getByRole('heading', { level: 1, name: /currículo/i })).toBeInTheDocument();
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

  it('shows the thumbnail image when the certificate has one', () => {
    render(
      <CertificateCard
        certificate={{ ...cert, thumb: 'certificates/thumbs/test.webp' }}
        onOpen={vi.fn()}
      />,
    );
    const img = screen.getByRole('img', { name: 'Curso de Teste' });
    expect(img).toHaveAttribute('src', expect.stringContaining('certificates/thumbs/test.webp'));
    expect(img).toHaveAttribute('loading', 'lazy');
  });

  it('falls back to the generic icon when there is no thumbnail', () => {
    render(<CertificateCard certificate={cert} onOpen={vi.fn()} />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('WorkCard', () => {
  const base: Work = {
    id: 'tcc',
    title: { pt: 'Meu TCC', en: 'My Thesis' },
    summary: { pt: 'resumo do trabalho', en: 'work summary' },
    type: 'tcc',
    year: 2026,
    tags: ['programacao'],
    featured: false,
  };

  it('offers the embedded reader for a work with a local PDF', async () => {
    const user = userEvent.setup();
    const onRead = vi.fn();
    render(<WorkCard work={{ ...base, file: 'works/tcc.pdf' }} onRead={onRead} />);
    await user.click(screen.getByRole('button', { name: /ler o pdf/i }));
    expect(onRead).toHaveBeenCalledOnce();
  });

  it('offers only an external link for a work hosted elsewhere', () => {
    render(<WorkCard work={{ ...base, url: 'https://example.org/tcc' }} onRead={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /ler o pdf/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /abrir/i })).toHaveAttribute(
      'href',
      'https://example.org/tcc',
    );
  });

  it('labels the document genre', () => {
    render(<WorkCard work={{ ...base, file: 'works/tcc.pdf' }} onRead={vi.fn()} />);
    expect(screen.getByText('TCC')).toBeInTheDocument();
  });
});

describe('ProjectCard media', () => {
  const base: EnrichedProject = {
    id: 'pcb',
    title: { pt: 'Placa KiCad', en: 'KiCad Board' },
    description: { pt: 'uma placa', en: 'a board' },
    tags: ['kicad'],
    source: 'manual',
    tech: ['KiCad'],
    featured: true,
    media: [],
  };

  it('renders a cover from the first media item, with its alt text', () => {
    render(
      <MemoryRouter>
        <ProjectCard
          project={{
            ...base,
            media: [{ src: 'media/pcb-card.webp', alt: { pt: 'Placa vista de cima', en: 'Top' } }],
          }}
          onOpenGallery={vi.fn()}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('img', { name: 'Placa vista de cima' })).toHaveAttribute(
      'src',
      expect.stringContaining('media/pcb-card.webp'),
    );
  });

  it('renders no cover and no repository link for a manual project without media', () => {
    render(
      <MemoryRouter>
        <ProjectCard project={base} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /código/i })).not.toBeInTheDocument();
    expect(screen.queryByTitle('GitHub stars')).not.toBeInTheDocument();
  });

  it('opens the gallery when the cover is activated', async () => {
    const user = userEvent.setup();
    const onOpenGallery = vi.fn();
    render(
      <MemoryRouter>
        <ProjectCard
          project={{
            ...base,
            media: [{ src: 'media/a.webp', alt: { pt: 'A', en: 'A' } }],
          }}
          onOpenGallery={onOpenGallery}
        />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: /ver imagens/i }));
    expect(onOpenGallery).toHaveBeenCalledOnce();
  });
});

describe('PublicationItem', () => {
  function renderPub(publication: Publication) {
    return render(
      <MemoryRouter>
        <PublicationItem publication={publication} />
      </MemoryRouter>,
    );
  }

  it('shows patent-specific fields and no reader link', () => {
    renderPub({
      id: 'pat',
      title: { pt: 'Dispositivo X', en: 'Device X' },
      type: 'patent',
      patentNumber: 'BR 10 2025 000000 0',
      patentOffice: 'INPI',
      patentStatus: { pt: 'Depositada', en: 'Filed' },
      tags: [],
    });
    expect(screen.getByText(/BR 10 2025 000000 0/)).toBeInTheDocument();
    expect(screen.getByText(/INPI/)).toBeInTheDocument();
    expect(screen.getByText(/Depositada/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /ler o pdf/i })).not.toBeInTheDocument();
  });

  it('shows ISBN and publisher for a book', () => {
    renderPub({
      id: 'bk',
      title: { pt: 'Livro', en: 'Book' },
      type: 'book',
      publisher: 'Editora Y',
      isbn: '978-85-000-0000-0',
      tags: [],
    });
    expect(screen.getByText(/Editora Y/)).toBeInTheDocument();
    expect(screen.getByText(/ISBN 978-85-000-0000-0/)).toBeInTheDocument();
  });

  it('links to the readable PDF when the publication points at a work', () => {
    renderPub({
      id: 'art',
      title: { pt: 'Artigo', en: 'Paper' },
      type: 'article',
      venue: 'SIGE',
      workId: 'tcc',
      tags: [],
    });
    expect(screen.getByRole('link', { name: /ler o pdf em trabalhos/i })).toHaveAttribute(
      'href',
      '/projetos',
    );
  });

  it('renders nothing in place of a missing abstract', () => {
    const { container } = renderPub({
      id: 'noabs',
      title: { pt: 'Sem resumo', en: 'No abstract' },
      type: 'article',
      tags: [],
    });
    expect(container.textContent).not.toContain('undefined');
    expect(screen.getByRole('heading', { name: 'Sem resumo' })).toBeInTheDocument();
  });
});
