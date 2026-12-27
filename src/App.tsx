import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ThemeToggle } from './components/ThemeToggle';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';
import { TextsPage } from './pages/TextsPage';
import type { RouteId } from './types';

function resolveRoute(pathname: string): RouteId | '404' {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return 'home';
  if (clean === '/thoughts') return 'thoughts';
  if (clean === '/admin') return 'admin';
  return '404';
}

function PortfolioShell() {
  const {
    state: { profile },
    lang
  } = usePortfolio();
  const [route, setRoute] = useState<RouteId | '404'>(() => resolveRoute(window.location.pathname));

  useEffect(() => {
    const onPopState = () => setRoute(resolveRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const titles: Record<RouteId | '404', string> = {
      home: `${profile.name} — ${profile.domain}`,
      thoughts: `Thoughts — ${profile.name}`,
      admin: `Admin — ${profile.name}`,
      '404': lang === 'fr' ? '404 — Page introuvable' : '404 — Not found'
    };
    const path = route === 'home' ? '/' : `/${route}`;
    document.title = titles[route];
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', `https://${profile.domain}${path}`);
    }
  }, [route, profile.name, profile.domain, lang]);

  const navigate = (next: RouteId) => {
    const targetPath = next === 'home' ? '/' : `/${next}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen text-text flex flex-col items-center px-4 sm:px-8">
      <ThemeToggle />

      {/* Top banner header */}
      <header className="w-full max-w-5xl pt-12 pb-2 flex flex-col items-center text-center">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
          className="group inline-flex items-baseline gap-1 font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-text hover:text-peach transition-colors"
        >
          <span className="text-peach">&gt;_</span>
          <span>{profile.domain}</span>
        </a>
        <p className="text-xs sm:text-sm text-subtext0 mt-1">{profile.tagline[lang]}</p>
      </header>

      {/* Main 2-column layout */}
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12 py-8">
        <div className="lg:col-span-1">
          <Sidebar profile={profile} onNavigate={navigate} />
        </div>

        <div className="lg:col-span-4 flex flex-col min-w-0">
          <Navbar activeRoute={route} onNavigate={navigate} />

          <main className="mt-2 flex-1">
            {route === 'home' && <HomePage />}
            {route === 'thoughts' && <TextsPage />}
            {route === 'admin' && <AdminPage />}
            {route === '404' && (
              <section className="panel-card font-mono flex flex-col justify-center items-center py-20 text-center">
                <h1 className="text-6xl font-extrabold text-peach">404</h1>
                <p className="text-subtext0 mt-2 mb-6">
                  {lang === 'fr' ? 'Page introuvable.' : 'Page not found.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-peach text-crust cursor-pointer"
                >
                  {lang === 'fr' ? "Retour à l'accueil" : 'Back to home'}
                </button>
              </section>
            )}
          </main>

          <footer className="flex flex-wrap justify-between items-center gap-3 text-overlay2 text-xs font-mono mt-10 pt-4 border-t border-surface0/70">
            <span>© {new Date().getFullYear()} {profile.name}</span>
            <div className="flex items-center gap-4">
              <a
                href={profile.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-peach transition-colors"
              >
                GitHub
              </a>
              <a
                href={profile.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-peach transition-colors"
              >
                LinkedIn
              </a>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <PortfolioProvider>
      <PortfolioShell />
    </PortfolioProvider>
  );
}
