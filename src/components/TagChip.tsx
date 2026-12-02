import { getTag } from '../lib/tags';
import { useLocalized } from '../i18n/useLocale';

/** Small pill showing a tag's localized label, tinted by its knowledge area color. */
export default function TagChip({ tag }: { tag: string }) {
  const localized = useLocalized();
  const info = getTag(tag);
  if (!info) return null;
  const color = info.color ?? '#64748b';
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {localized(info.label)}
    </span>
  );
}
