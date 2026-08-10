import { useTranslation } from 'react-i18next';
import type { Locale, LocalizedString } from '../content/types';

/** Current UI locale narrowed to the two supported languages. */
export function useLocale(): Locale {
  const { i18n } = useTranslation();
  return i18n.language.toLowerCase().startsWith('en') ? 'en' : 'pt';
}

/** Returns a picker that resolves a bilingual field to the active locale. */
export function useLocalized(): (value: LocalizedString) => string {
  const locale = useLocale();
  return (value: LocalizedString) => value[locale];
}
