import { Suspense, lazy, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { projects, works } from '../content';
import { github } from '../content/generated';
import { enrichProjects } from '../lib/projects';
import { useLocalized } from '../i18n/useLocale';
import Section from '../components/Section';
import ProjectCard from '../components/ProjectCard';
import WorkCard from '../components/WorkCard';
import MediaGallery from '../components/MediaGallery';
import type { Work } from '../content/types';
import type { EnrichedProject } from '../lib/projects';

// Heavy react-pdf viewer lives in its own lazily-loaded chunk.
const PdfViewer = lazy(() => import('../components/PdfViewer'));

export default function Projects() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const enriched = useMemo(() => enrichProjects(projects, github.repos), []);
  const featured = enriched.filter((p) => p.featured);
  const others = enriched.filter((p) => !p.featured);

  // Only works with a local PDF can be opened in the viewer.
  const [activeWork, setActiveWork] = useState<Work | null>(null);
  const workUrl = activeWork?.file ? `${import.meta.env.BASE_URL}${activeWork.file}` : '';
  const [galleryProject, setGalleryProject] = useState<EnrichedProject | null>(null);

  if (enriched.length === 0 && works.length === 0) {
    return (
      <div>
        <h1 className="text-3xl font-bold">{t('projects.title')}</h1>
        <p className="mt-4 text-neutral-500">{t('projects.empty')}</p>
      </div>
    );
  }

  return (
    <div>
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('projects.title')}</h1>
        <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">
          {t('projects.subtitle')}
        </p>
      </header>

      {featured.length > 0 && (
        <Section title={t('projects.featured')}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <ProjectCard key={p.id} project={p} onOpenGallery={() => setGalleryProject(p)} />
            ))}
          </div>
        </Section>
      )}

      {works.length > 0 && (
        <Section title={t('works.title')} subtitle={t('works.subtitle')}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {works.map((w) => (
              <WorkCard key={w.id} work={w} onRead={() => setActiveWork(w)} />
            ))}
          </div>
        </Section>
      )}

      {others.length > 0 && (
        <Section title={t('projects.all')}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p) => (
              <ProjectCard key={p.id} project={p} onOpenGallery={() => setGalleryProject(p)} />
            ))}
          </div>
        </Section>
      )}

      {activeWork?.file && (
        <Suspense fallback={null}>
          <PdfViewer
            fileUrl={workUrl}
            title={localized(activeWork.title)}
            onClose={() => setActiveWork(null)}
          />
        </Suspense>
      )}

      {galleryProject && galleryProject.media.length > 0 && (
        <MediaGallery
          items={galleryProject.media}
          title={localized(galleryProject.title)}
          onClose={() => setGalleryProject(null)}
        />
      )}
    </div>
  );
}
