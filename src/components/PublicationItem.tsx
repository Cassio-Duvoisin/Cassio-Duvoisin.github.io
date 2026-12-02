import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Publication } from '../content/types';
import { useLocalized } from '../i18n/useLocale';
import TagChip from './TagChip';

/**
 * Builds the metadata line for a publication, using only the fields that its genre
 * actually carries. A label is never rendered without a value.
 */
function useMetadata(publication: Publication): string[] {
  const { t } = useTranslation();
  const localized = useLocalized();
  const parts: string[] = [];

  switch (publication.type) {
    case 'patent':
      if (publication.patentNumber) {
        parts.push(`${t('publications.field.number')}: ${publication.patentNumber}`);
      }
      if (publication.patentOffice) parts.push(publication.patentOffice);
      if (publication.patentStatus) parts.push(localized(publication.patentStatus));
      break;
    case 'book':
    case 'chapter':
      if (publication.publisher) parts.push(publication.publisher);
      if (publication.venue) parts.push(publication.venue);
      if (publication.isbn) parts.push(`ISBN ${publication.isbn}`);
      break;
    case 'monograph':
      if (publication.context) parts.push(publication.context);
      if (publication.venue) parts.push(publication.venue);
      break;
    default:
      if (publication.venue) parts.push(publication.venue);
      if (publication.doi) parts.push(`DOI ${publication.doi}`);
  }
  return parts;
}

export default function PublicationItem({ publication }: { publication: Publication }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const metadata = useMetadata(publication);

  return (
    <article className="border-l-2 border-brand/40 py-4 pl-5">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h3 className="text-lg font-semibold">{localized(publication.title)}</h3>
        {publication.year && <span className="text-sm text-neutral-500">{publication.year}</span>}
      </div>

      {publication.authors && (
        <p className="mt-1 text-sm italic text-neutral-500">{publication.authors}</p>
      )}
      {metadata.length > 0 && (
        <p className="mt-1 text-sm text-neutral-500">{metadata.join(' — ')}</p>
      )}

      {publication.abstract && (
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          {localized(publication.abstract)}
        </p>
      )}

      {publication.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {publication.tags.map((tag) => (
            <TagChip key={tag} tag={tag} />
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
        {publication.link && (
          <a
            href={publication.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand hover:underline"
          >
            {t('publications.readMore')} ↗
          </a>
        )}
        {/* The PDF is hosted once, in works.json; this only points at it. */}
        {publication.workId && (
          <Link to="/projetos" className="text-brand hover:underline">
            {t('publications.readPdf')} →
          </Link>
        )}
      </div>
    </article>
  );
}
