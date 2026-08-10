import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { projects } from '../content';
import { github } from '../content/generated';
import { enrichProjects } from '../lib/projects';
import Section from '../components/Section';
import ProjectCard from '../components/ProjectCard';

export default function Projects() {
  const { t } = useTranslation();
  const enriched = useMemo(() => enrichProjects(projects, github.repos), []);
  const featured = enriched.filter((p) => p.featured);
  const others = enriched.filter((p) => !p.featured);

  if (enriched.length === 0) {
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
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </Section>
      )}

      {others.length > 0 && (
        <Section title={t('projects.all')}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
