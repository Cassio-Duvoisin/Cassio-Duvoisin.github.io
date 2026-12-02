import { useTranslation } from 'react-i18next';
import type { Work } from '../content/types';
import { useLocalized } from '../i18n/useLocale';
import TagChip from './TagChip';

/**
 * An academic work (TCC, paper, report). Reads its PDF in the embedded viewer when the
 * document is hosted here; falls back to an external link when it lives elsewhere.
 */
export default function WorkCard({ work, onRead }: { work: Work; onRead: () => void }) {
  const { t } = useTranslation();
  const localized = useLocalized();

  return (
    <article className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
        {/* Darker than `text-brand` in light mode: the brand orange on a 10% tint lands at
            4.48:1, just under the 4.5:1 the accessibility gate requires at this size. */}
        <span className="rounded-full bg-brand/10 px-2 py-0.5 text-orange-900 dark:text-brand">
          {t(`works.type.${work.type}`)}
        </span>
        {work.year && <span className="text-neutral-500">{work.year}</span>}
      </div>

      <h3 className="mt-3 text-lg font-semibold leading-snug">{localized(work.title)}</h3>

      {(work.context || work.advisor) && (
        <p className="mt-1 text-sm text-neutral-500">
          {[work.context, work.advisor && `${t('works.advisor')}: ${work.advisor}`]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}

      <p className="mt-2 flex-1 text-sm text-neutral-600 dark:text-neutral-400">
        {localized(work.summary)}
      </p>

      {work.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {work.tags.map((tag) => (
            <TagChip key={tag} tag={tag} />
          ))}
        </div>
      )}

      <div className="mt-4 flex gap-3 text-sm font-semibold">
        {work.file ? (
          <button type="button" onClick={onRead} className="text-brand hover:underline">
            {t('works.read')} →
          </button>
        ) : (
          work.url && (
            <a
              href={work.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand hover:underline"
            >
              {t('works.open')} ↗
            </a>
          )
        )}
      </div>
    </article>
  );
}
