import { useEffect, useState } from 'react';
import { Languages, Moon, Sun } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

type Theme = 'dark' | 'light';

export function ThemeToggle() {
  const { lang, toggleLang } = usePortfolio();
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('portfolio_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!('startViewTransition' in document) || reduceMotion) {
      apply();
      return;
    }

    (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(
      apply
    );
  };

  return (
    <div className="fixed top-5 right-5 z-40 flex items-center gap-2">
      <button
        type="button"
        onClick={toggleLang}
        lang={lang === 'fr' ? 'en' : 'fr'}
        aria-label={lang === 'fr' ? 'Switch language to English' : 'Passer la langue en français'}
        data-tooltip={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
        className="h-10 px-3 rounded-lg bg-base-darker/95 border border-surface0 text-peach shadow-md hover:border-peach/60 transition-colors cursor-pointer inline-flex items-center gap-1.5 font-mono text-xs font-bold tracking-wider backdrop-blur-xs"
      >
        <Languages className="size-4" aria-hidden="true" />
        <span>{lang.toUpperCase()}</span>
      </button>

      <button
        type="button"
        onClick={handleToggleTheme}
        aria-label={
          theme === 'dark'
            ? lang === 'fr'
              ? 'Passer en mode clair'
              : 'Switch to light mode'
            : lang === 'fr'
              ? 'Passer en mode nuit étoilée'
              : 'Switch to starry night dark mode'
        }
        data-tooltip={
          theme === 'dark'
            ? lang === 'fr'
              ? 'Mode clair'
              : 'Light mode'
            : lang === 'fr'
              ? 'Mode nuit'
              : 'Night mode'
        }
        className="size-10 rounded-lg bg-base-darker/95 border border-surface0 text-peach shadow-md hover:border-peach/60 transition-colors cursor-pointer inline-flex items-center justify-center backdrop-blur-xs"
      >
        {theme === 'dark' ? (
          <Moon className="size-5" aria-hidden="true" />
        ) : (
          <Sun className="size-5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
