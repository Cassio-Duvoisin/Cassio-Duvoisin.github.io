import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { publications } from '../content';
import { groupPublications } from '../lib/publications';
import Section from '../components/Section';
import PublicationItem from '../components/PublicationItem';

export default function Publications() {
  const { t } = useTranslation();
  const groups = useMemo(() => groupPublications(publications), []);

  return (
    <div>
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('publications.title')}</h1>
        <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">
          {t('publications.subtitle')}
        </p>
      </header>

      {groups.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-neutral-500 dark:border-neutral-700">
          {t('publications.empty')}
        </p>
      ) : (
        groups.map((group) => (
          <Section key={group.type} title={t(`publications.type.${group.type}`)}>
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {group.items.map((pub) => (
                <PublicationItem key={pub.id} publication={pub} />
              ))}
            </div>
          </Section>
        ))
      )}
    </div>
  );
}
