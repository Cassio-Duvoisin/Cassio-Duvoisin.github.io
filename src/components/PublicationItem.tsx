import { useTranslation } from 'react-i18next';
import type { Publication } from '../content/types';
import { useLocalized } from '../i18n/useLocale';
import TagChip from './TagChip';

export default function PublicationItem({ publication }: { publication: Publication }) {
  const { t } = useTranslation();
  const localized = useLocalized();

  return (
    <article className="border-l-2 border-brand/40 py-4 pl-5">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h3 className="text-lg font-semibold">{localized(publication.title)}</h3>
        {publication.year && <span className="text-sm text-neutral-500">{publication.year}</span>}
      </div>
      {(publication.venue || publication.authors) && (
        <p className="mt-1 text-sm italic text-neutral-500">
          {[publication.authors, publication.venue].filter(Boolean).join(' — ')}
        </p>
      )}
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        {localized(publication.abstract)}
      </p>
      {publication.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {publication.tags.map((tag) => (
            <TagChip key={tag} tag={tag} />
          ))}
        </div>
      )}
      {publication.link && (
        <a
          href={publication.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-sm font-semibold text-brand hover:underline"
        >
          {t('publications.readMore')} ↗
        </a>
      )}
    </article>
  );
}
