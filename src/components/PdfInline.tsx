import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Load the pdf.js worker from the bundled dependency (hashed asset via Vite).
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

/**
 * Inline (non-modal) PDF renderer that lays out every page at the container width.
 * Heavy react-pdf / pdf.js dependency — import this component lazily. Shows a graceful
 * "unavailable" state when the file is missing (e.g. before the owner uploads a CV).
 */
export default function PdfInline({ fileUrl }: { fileUrl: string }) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [numPages, setNumPages] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) =>
      setWidth(Math.min(900, entries[0].contentRect.width)),
    );
    observer.observe(el);
    setWidth(Math.min(900, el.clientWidth));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="w-full">
      {failed ? (
        <div className="rounded-xl border border-dashed border-neutral-300 p-8 text-center dark:border-neutral-700">
          <p className="font-medium">{t('cv.unavailable')}</p>
          <p className="mt-2 text-sm text-neutral-500">{t('cv.unavailableHint')}</p>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-3 text-sm font-semibold">
            <a href={fileUrl} download className="text-brand hover:underline">
              {t('cv.download')}
            </a>
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand hover:underline"
            >
              {t('cv.openTab')} ↗
            </a>
          </div>
          <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
            <Document
              file={fileUrl}
              onLoadSuccess={({ numPages: n }) => setNumPages(n)}
              onLoadError={() => setFailed(true)}
              onSourceError={() => setFailed(true)}
              loading={<p className="p-8 text-center text-neutral-500">…</p>}
              error={<span className="hidden" />}
            >
              {Array.from({ length: numPages }, (_, i) => (
                <Page
                  key={i}
                  pageNumber={i + 1}
                  width={width}
                  className="border-b border-neutral-200 last:border-0 dark:border-neutral-800"
                />
              ))}
            </Document>
          </div>
        </>
      )}
    </div>
  );
}
