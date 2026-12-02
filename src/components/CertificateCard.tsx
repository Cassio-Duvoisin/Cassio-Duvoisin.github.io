import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Certificate } from '../content/types';
import { useLocalized } from '../i18n/useLocale';
import TagChip from './TagChip';

export default function CertificateCard({
  certificate,
  onOpen,
}: {
  certificate: Certificate;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const localized = useLocalized();
  // Falls back to the generic icon when there is no thumbnail, or when it fails to load.
  const [thumbFailed, setThumbFailed] = useState(false);
  const thumb = certificate.thumb && !thumbFailed ? certificate.thumb : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900">
      <button
        type="button"
        onClick={onOpen}
        className="relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br from-brand/15 to-brand-accent/15 transition group-hover:from-brand/25"
        aria-label={`${t('certificates.view')}: ${localized(certificate.title)}`}
      >
        {thumb ? (
          <img
            src={`${import.meta.env.BASE_URL}${thumb}`}
            alt={localized(certificate.title)}
            loading="lazy"
            width={640}
            height={905}
            onError={() => setThumbFailed(true)}
            // Anchor to the top: a certificate's crest and title sit on the first third.
            className="h-full w-full object-cover object-top transition group-hover:scale-[1.03]"
          />
        ) : (
          <svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-brand"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6M9 15l2 2 4-4" />
          </svg>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold leading-snug">{localized(certificate.title)}</h3>
        <p className="mt-1 text-sm text-neutral-500">
          {certificate.issuer}
          {certificate.date ? ` · ${certificate.date}` : ''}
        </p>
        {certificate.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {certificate.tags.map((tag) => (
              <TagChip key={tag} tag={tag} />
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={onOpen}
          className="mt-4 self-start text-sm font-semibold text-brand hover:underline"
        >
          {t('certificates.view')} →
        </button>
      </div>
    </article>
  );
}
