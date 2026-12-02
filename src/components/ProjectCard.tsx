import { useTranslation } from 'react-i18next';
import type { EnrichedProject } from '../lib/projects';
import { useLocalized } from '../i18n/useLocale';
import TagChip from './TagChip';

export default function ProjectCard({
  project,
  onOpenGallery,
}: {
  project: EnrichedProject;
  onOpenGallery?: () => void;
}) {
  const { t } = useTranslation();
  const localized = useLocalized();
  // Explicit `image` wins; otherwise the first gallery item doubles as the cover.
  const cover = project.image ?? project.media[0]?.src;
  const coverAlt = project.media[0]?.alt;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900">
      {cover && (
        <button
          type="button"
          onClick={onOpenGallery}
          disabled={!onOpenGallery || project.media.length === 0}
          aria-label={`${t('media.view')}: ${localized(project.title)}`}
          className="group/cover h-44 w-full overflow-hidden bg-neutral-100 disabled:cursor-default dark:bg-neutral-800"
        >
          <img
            src={`${import.meta.env.BASE_URL}${cover}`}
            alt={coverAlt ? localized(coverAlt) : localized(project.title)}
            loading="lazy"
            width={800}
            height={450}
            className="h-full w-full object-cover transition group-hover/cover:scale-[1.03]"
          />
        </button>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold">{localized(project.title)}</h3>
          {typeof project.stars === 'number' && project.stars > 0 && (
            <span className="shrink-0 text-xs text-neutral-500" title="GitHub stars">
              ★ {project.stars}
            </span>
          )}
        </div>

        <p className="mt-2 flex-1 text-sm text-neutral-600 dark:text-neutral-400">
          {localized(project.description)}
        </p>

        {project.tech.length > 0 && (
          <p className="mt-3 text-xs font-medium uppercase tracking-wide text-neutral-500">
            {project.tech.join(' · ')}
          </p>
        )}

        {project.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {project.tags.map((tag) => (
              <TagChip key={tag} tag={tag} />
            ))}
          </div>
        )}

        <div className="mt-4 flex gap-3 text-sm font-semibold">
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand hover:underline"
            >
              {t('projects.code')} ↗
            </a>
          )}
          {project.url && (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand hover:underline"
            >
              {t('projects.demo')} ↗
            </a>
          )}
          {project.media.length > 1 && onOpenGallery && (
            <button type="button" onClick={onOpenGallery} className="text-brand hover:underline">
              {t('media.gallery')} ({project.media.length})
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
