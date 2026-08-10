import { useTranslation } from 'react-i18next';

export default function Footer() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-neutral-200 py-8 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
      <p>
        © {year} Cassio Duvoisin. {t('footer.rights')}
      </p>
      <p className="mt-1">{t('footer.builtWith')}</p>
    </footer>
  );
}
