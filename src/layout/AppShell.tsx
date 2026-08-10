import { Outlet } from 'react-router-dom';
import Nav from './Nav';
import Footer from './Footer';
import { useTheme } from '../hooks/useTheme';

/** App chrome: sticky nav, routed page content, and footer. */
export default function AppShell() {
  const { theme, toggle } = useTheme();
  return (
    <div className="flex min-h-screen flex-col">
      <Nav theme={theme} onToggleTheme={toggle} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
