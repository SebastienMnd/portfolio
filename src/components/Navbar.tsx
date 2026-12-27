import { FileText } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import type { RouteId } from '../types';

interface NavbarProps {
  activeRoute: RouteId | '404';
  onNavigate: (route: RouteId) => void;
}

const SPA_ITEMS: { id: 'home' | 'thoughts'; label: string; href: string }[] = [
  { id: 'home', label: 'home', href: '/' },
  { id: 'thoughts', label: 'thoughts', href: '/thoughts' }
];

export function Navbar({ activeRoute, onNavigate }: NavbarProps) {
  const { lang } = usePortfolio();
  const activeIndex = SPA_ITEMS.findIndex((item) => item.id === activeRoute);

  return (
    <nav
      aria-label={lang === 'fr' ? 'Navigation principale' : 'Main navigation'}
      className="panel-card !p-1.5 mb-2 w-fit"
    >
      <div className="relative grid grid-cols-3 gap-1.5">
        {activeIndex !== -1 && (
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-peach rounded w-[calc((100%/3)-0.25rem)] pointer-events-none z-10 transition-transform duration-300 ease-out"
            style={{
              transform: `translateX(calc(${activeIndex * 100}% + ${activeIndex * 0.375}rem))`
            }}
          />
        )}

        {SPA_ITEMS.map((item) => {
          const isActive = item.id === activeRoute;
          return (
            <a
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.id);
              }}
              className={`relative z-20 font-medium text-sm text-center px-5 py-1.5 rounded transition-colors ${
                isActive ? 'text-crust font-semibold' : 'text-text hover:bg-surface0/50'
              }`}
            >
              {item.label}
            </a>
          );
        })}

        {/* Direct PDF CV link (FR or EN based on active language) */}
        <a
          href={`/api/cv?lang=${lang}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={lang === 'fr' ? 'Ouvrir le CV au format PDF (FR)' : 'Open Resume PDF (EN)'}
          className="relative z-20 font-medium text-sm text-center px-5 py-1.5 rounded text-text hover:bg-surface0/50 hover:text-peach transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <FileText className="size-3.5" aria-hidden="true" />
          <span>resume</span>
        </a>
      </div>
    </nav>
  );
}
