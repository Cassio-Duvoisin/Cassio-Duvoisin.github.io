import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MediaItem } from '../content/types';
import { useLocalized } from '../i18n/useLocale';

/**
 * Full-screen image gallery for a project's media. Keyboard-operable (arrows to move,
 * Escape to close) and returns focus to the element that opened it.
 */
export default function MediaGallery({
  items,
  title,
  startIndex = 0,
  onClose,
}: {
  items: MediaItem[];
  title: string;
  startIndex?: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [index, setIndex] = useState(startIndex);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element | null>(null);

  const go = useCallback(
    (delta: number) => setIndex((i) => (i + delta + items.length) % items.length),
    [items.length],
  );

  useEffect(() => {
    openerRef.current = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      // Give focus back so keyboard users do not land at the top of the document.
      (openerRef.current as HTMLElement | null)?.focus?.();
    };
  }, [onClose, go]);

  const current = items[index];
  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 text-white">
        <h2 className="truncate text-sm font-semibold sm:text-base">{title}</h2>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t('media.close')}
          className="rounded-full bg-white/10 px-3 py-1 text-sm hover:bg-white/20"
        >
          ✕
        </button>
      </div>

      <div
        className="flex flex-1 flex-col items-center justify-center gap-4 overflow-auto p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={`${import.meta.env.BASE_URL}${current.src}`}
          alt={localized(current.alt)}
          className="max-h-[70vh] max-w-full rounded-lg object-contain"
        />
        {current.caption && (
          <p className="max-w-2xl text-center text-sm text-white/80">
            {localized(current.caption)}
          </p>
        )}

        {items.length > 1 && (
          <div className="flex items-center gap-4 text-white">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t('media.previous')}
              className="rounded bg-white/10 px-3 py-1 hover:bg-white/20"
            >
              ←
            </button>
            <span className="text-sm">
              {index + 1} / {items.length}
            </span>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t('media.next')}
              className="rounded bg-white/10 px-3 py-1 hover:bg-white/20"
            >
              →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
