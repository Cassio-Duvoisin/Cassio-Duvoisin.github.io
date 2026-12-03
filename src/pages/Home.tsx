import { Suspense, lazy, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { profile, projects } from '../content';
import { lattes } from '../content/generated';
import { enrichProjects } from '../lib/projects';
import { useLocalized } from '../i18n/useLocale';
import Section from '../components/Section';
import ProjectCard from '../components/ProjectCard';
import SocialLinks from '../components/SocialLinks';

// Graph lives in its own chunk (d3-hierarchy); loaded on demand.
const KnowledgeGraph = lazy(() => import('../components/KnowledgeGraph'));

export default function Home() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const featured = useMemo(
    () =>
      enrichProjects(projects, [])
        .filter((p) => p.featured)
        .slice(0, 3),
    [],
  );

  return (
    <div>
      {/* Hero — two columns so the space is used on wide screens */}
      <section className="grid items-start gap-8 py-6 sm:py-10 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand">
            {lattes.citationName}
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
            {lattes.fullName}
          </h1>
          <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
            {localized(profile.headline)}
          </p>
          <p className="mt-3 text-neutral-600 dark:text-neutral-400">{localized(profile.bio)}</p>
          <div className="mt-6">
            <SocialLinks socials={profile.socials} />
          </div>
        </div>

        <aside className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 lg:col-span-2">
          <dl className="space-y-3 text-sm">
            {lattes.education[0] && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-neutral-500">
                  {t('home.education')}
                </dt>
                <dd className="mt-0.5 font-medium">
                  {lattes.education[0].course ?? localized(lattes.education[0].degree)}
                </dd>
                <dd className="text-neutral-500">{lattes.education[0].institution}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs uppercase tracking-wide text-neutral-500">
                {t('home.contact')}
              </dt>
              <dd className="mt-0.5 text-neutral-600 dark:text-neutral-300">
                {localized(profile.location)}
              </dd>
            </div>
            {profile.languages.length > 0 && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-neutral-500">
                  {t('home.languages')}
                </dt>
                <dd className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-neutral-600 dark:text-neutral-300">
                  {profile.languages.map((lang) => (
                    <span key={lang.name.en}>{localized(lang.name)}</span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </section>

      {/* Knowledge graph — the home differentiator */}
      <Section title={t('home.graphTitle')} subtitle={t('home.graphSubtitle')}>
        <Suspense
          fallback={
            <div className="h-[460px] animate-pulse rounded-2xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/40" />
          }
        >
          <KnowledgeGraph />
        </Suspense>
      </Section>

      {/* Featured projects */}
      {featured.length > 0 && (
        <Section title={t('home.featuredProjects')}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
          <Link
            to="/projetos"
            className="mt-6 inline-block text-sm font-semibold text-brand hover:underline"
          >
            {t('home.seeAllProjects')} →
          </Link>
        </Section>
      )}

      {/* Education + Languages */}
      <div className="grid gap-10 sm:grid-cols-2">
        {lattes.education.length > 0 && (
          <Section title={t('home.education')}>
            <ul className="space-y-4">
              {lattes.education.map((ed, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
                >
                  <p className="font-semibold">{ed.course ?? localized(ed.degree)}</p>
                  <p className="text-sm text-neutral-500">{ed.institution}</p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {localized(ed.degree)} · {localized(ed.status)}
                    {ed.startYear && ` · ${ed.startYear}–${ed.endYear ?? t('common.present')}`}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {profile.languages.length > 0 && (
          <Section title={t('home.languages')}>
            <ul className="space-y-3">
              {profile.languages.map((lang) => (
                <li key={lang.name.en} className="flex items-center justify-between gap-4">
                  <span className="font-medium">{localized(lang.name)}</span>
                  <span className="text-sm text-neutral-500">{localized(lang.level)}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </div>
  );
}
