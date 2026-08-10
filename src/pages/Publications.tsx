import { useTranslation } from 'react-i18next';
import { publications } from '../content';
import PublicationItem from '../components/PublicationItem';

export default function Publications() {
  const { t } = useTranslation();

  return (
    <div>
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('publications.title')}</h1>
        <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">
          {t('publications.subtitle')}
        </p>
      </header>

      {publications.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-neutral-500 dark:border-neutral-700">
          {t('publications.empty')}
        </p>
      ) : (
        <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {publications.map((pub) => (
            <PublicationItem key={pub.id} publication={pub} />
          ))}
        </div>
      )}
    </div>
  );
}
