import { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../i18n/useLocale';
import type { Locale } from '../content/types';

// Heavy react-pdf viewer in its own lazy chunk.
const PdfInline = lazy(() => import('../components/PdfInline'));

/**
 * The two CV versions. Built from documents/Curriculum/*.tex by `npm run build:cv` and
 * committed — the CI has no XeLaTeX, so the PDFs ship as artifacts.
 */
const VERSIONS: { id: Locale; file: string }[] = [
  { id: 'pt', file: 'curriculo/curriculo-pt.pdf' },
  { id: 'en', file: 'curriculo/curriculo-en.pdf' },
];

export default function Curriculo() {
  const { t } = useTranslation();
  const locale = useLocale();
  // The UI language only picks the DEFAULT: a Brazilian recruiter may still want the
  // English CV, so the choice stays the visitor's.
  const [version, setVersion] = useState<Locale>(locale);
  const active = VERSIONS.find((v) => v.id === version) ?? VERSIONS[0];
  const fileUrl = `${import.meta.env.BASE_URL}${active.file}`;

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('cv.title')}</h1>
        <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">{t('cv.subtitle')}</p>
      </header>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span id="cv-version-label" className="text-sm font-medium text-neutral-500">
          {t('cv.version')}
        </span>
        <div
          role="group"
          aria-labelledby="cv-version-label"
          className="inline-flex rounded-full border border-neutral-200 p-0.5 dark:border-neutral-800"
        >
          {VERSIONS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVersion(v.id)}
              aria-pressed={v.id === version}
              className={[
                'rounded-full px-3 py-1 text-sm font-semibold transition',
                v.id === version
                  ? 'bg-brand text-white'
                  : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800',
              ].join(' ')}
            >
              {t(`cv.version_${v.id}`)}
            </button>
          ))}
        </div>
      </div>

      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/40" />
        }
      >
        {/* `key` remounts the viewer on switch, resetting any previous load-failure state. */}
        <PdfInline key={version} fileUrl={fileUrl} />
      </Suspense>
    </div>
  );
}
