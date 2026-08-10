import { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';

// Heavy react-pdf viewer in its own lazy chunk.
const PdfInline = lazy(() => import('../components/PdfInline'));

// The owner updates the CV by replacing this file in the repo.
const CV_URL = `${import.meta.env.BASE_URL}curriculo/curriculo.pdf`;

export default function Curriculo() {
  const { t } = useTranslation();

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('cv.title')}</h1>
        <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">{t('cv.subtitle')}</p>
      </header>

      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/40" />
        }
      >
        <PdfInline fileUrl={CV_URL} />
      </Suspense>
    </div>
  );
}
