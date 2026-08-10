import { useTranslation } from 'react-i18next';
import { useLocale } from '../i18n/useLocale';

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const locale = useLocale();
  const next = locale === 'pt' ? 'en' : 'pt';

  return (
    <button
      type="button"
      onClick={() => void i18n.changeLanguage(next)}
      aria-label={t('common.language')}
      title={t('common.language')}
      className="inline-flex h-9 items-center gap-1 rounded-full border border-neutral-300 px-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-800"
    >
      <span className={locale === 'pt' ? 'text-brand' : 'text-neutral-500 dark:text-neutral-400'}>
        PT
      </span>
      <span className="text-neutral-400" aria-hidden="true">
        /
      </span>
      <span className={locale === 'en' ? 'text-brand' : 'text-neutral-500 dark:text-neutral-400'}>
        EN
      </span>
    </button>
  );
}
