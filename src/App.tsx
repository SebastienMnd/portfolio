import { Suspense, lazy, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ThemeToggle } from './components/ThemeToggle';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { HomePage } from './pages/HomePage';
import type { RouteId } from './types';

const TextsPage = lazy(() =>
  import('./pages/TextsPage').then((m) => ({ default: m.TextsPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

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
    document.title = titles[route];

    // Robots meta: noindex on 404 and /admin
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      robotsMeta.setAttribute(
        'content',
        route === '404' || route === 'admin' ? 'noindex, nofollow' : 'index, follow'
      );
    }

    // Canonical: remove on 404 and /admin, set exact URL on indexable pages
    let canonical = document.querySelector('link[rel="canonical"]');
    if (route === '404' || route === 'admin') {
      canonical?.remove();
    } else {
      const path = route === 'home' ? '/' : `/${route}`;
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-peach focus:text-crust focus:font-semibold focus:text-xs"
      >
        {lang === 'fr' ? 'Aller au contenu principal' : 'Skip to main content'}
      </a>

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

          <main id="main-content" className="mt-2 flex-1">
            {route === 'home' && <HomePage />}
            {route === 'thoughts' && (
              <Suspense
                fallback={
                  <p className="font-mono text-xs text-subtext0 py-8 text-center">
                    {lang === 'fr' ? 'Chargement...' : 'Loading...'}
                  </p>
                }
              >
                <TextsPage />
              </Suspense>
            )}
            {route === 'admin' && (
              <Suspense
                fallback={
                  <p className="font-mono text-xs text-subtext0 py-8 text-center">
                    {lang === 'fr' ? 'Chargement...' : 'Loading...'}
                  </p>
                }
              >
                <AdminPage />
              </Suspense>
            )}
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
