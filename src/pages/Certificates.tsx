import { Suspense, lazy, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { certificates } from '../content';
import { useLocalized } from '../i18n/useLocale';
import CertificateCard from '../components/CertificateCard';
import type { Certificate } from '../content/types';

// Heavy react-pdf viewer lives in its own lazily-loaded chunk.
const PdfViewer = lazy(() => import('../components/PdfViewer'));

export default function Certificates() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [active, setActive] = useState<Certificate | null>(null);

  const fileUrl = useMemo(
    () => (active ? `${import.meta.env.BASE_URL}${active.file}` : ''),
    [active],
  );

  return (
    <div>
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('certificates.title')}</h1>
        <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">
          {t('certificates.subtitle')}
        </p>
      </header>

      {certificates.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-neutral-500 dark:border-neutral-700">
          {t('certificates.empty')}
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {certificates.map((cert) => (
            <CertificateCard key={cert.id} certificate={cert} onOpen={() => setActive(cert)} />
          ))}
        </div>
      )}

      {active && (
        <Suspense fallback={null}>
          <PdfViewer
            fileUrl={fileUrl}
            title={localized(active.title)}
            onClose={() => setActive(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
