import { useEffect, useState } from 'react';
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
 * Full-screen modal PDF viewer. This module carries the heavy react-pdf / pdf.js
 * dependency and is imported lazily so it stays out of the main bundle.
 */
export default function PdfViewer({
  fileUrl,
  title,
  onClose,
}: {
  fileUrl: string;
  title: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex flex-col bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 text-white">
        <h2 className="truncate text-sm font-semibold sm:text-base">{title}</h2>
        <div className="flex items-center gap-3">
          <a
            href={fileUrl}
            download
            onClick={(e) => e.stopPropagation()}
            className="text-sm font-medium hover:underline"
          >
            {t('certificates.download')}
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('certificates.close')}
            className="rounded-full bg-white/10 px-3 py-1 text-sm hover:bg-white/20"
          >
            ✕
          </button>
        </div>
      </div>

      <div
        className="flex flex-1 flex-col items-center overflow-auto p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <Document
          file={fileUrl}
          onLoadSuccess={({ numPages: n }) => {
            setNumPages(n);
            setPage(1);
          }}
          loading={<p className="text-white">…</p>}
          error={<p className="text-white">PDF</p>}
        >
          <Page pageNumber={page} width={Math.min(800, window.innerWidth - 48)} />
        </Document>

        {numPages > 1 && (
          <div className="mt-3 flex items-center gap-4 text-white">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded bg-white/10 px-3 py-1 disabled:opacity-40"
            >
              ←
            </button>
            <span className="text-sm">
              {page} / {numPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(numPages, p + 1))}
              disabled={page >= numPages}
              className="rounded bg-white/10 px-3 py-1 disabled:opacity-40"
            >
              →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
