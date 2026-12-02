import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ThemeToggle from '../components/ThemeToggle';
import type { Theme } from '../hooks/useTheme';

const LINKS = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/curriculo', key: 'nav.cv', end: false },
  { to: '/projetos', key: 'nav.projects', end: false },
  { to: '/publicacoes', key: 'nav.publications', end: false },
  { to: '/certificados', key: 'nav.certificates', end: false },
];

export default function Nav({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200/70 bg-white/80 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/80">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <NavLink
          to="/"
          className="text-lg font-extrabold tracking-tight"
          aria-label="Cassio Duvoisin"
        >
          Cassio<span className="text-brand">.</span>Duvoisin
        </NavLink>

        <div className="flex items-center gap-1 overflow-x-auto sm:gap-2">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                [
                  'whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-brand text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800',
                ].join(' ')
              }
            >
              {t(link.key)}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </nav>
    </header>
  );
}
