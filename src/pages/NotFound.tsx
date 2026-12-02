import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-6xl font-black text-brand">404</p>
      <h1 className="text-2xl font-bold">{t('common.notFoundTitle')}</h1>
      <p className="opacity-70">{t('common.notFoundText')}</p>
      <Link
        to="/"
        className="rounded-full bg-brand px-5 py-2 font-semibold text-white transition hover:opacity-90"
      >
        {t('common.backHome')}
      </Link>
    </section>
  );
}
