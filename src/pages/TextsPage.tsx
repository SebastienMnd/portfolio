import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Tag } from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { usePortfolio } from '../context/PortfolioContext';
import type { Lang } from '../types';

const ARTICLES_PER_PAGE = 4;

function formatArticleDate(isoDate: string, lang: Lang): string {
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function TextsPage() {
  const {
    state: { articles },
    lang
  } = usePortfolio();
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const publishedArticles = useMemo(() => {
    return [...articles]
      .filter((a) => a.published)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [articles]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    publishedArticles.forEach((a) => a.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [publishedArticles]);

  const visibleArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedArticles.filter((a) => {
      const title = (a.title[lang] || a.title.fr || a.title.en).toLowerCase();
      const body = (a.content[lang] || a.content.fr || a.content.en).toLowerCase();
      const matchesTag = !activeTag || a.tags.includes(activeTag);
      const matchesQuery =
        !q ||
        title.includes(q) ||
        body.includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesQuery;
    });
  }, [publishedArticles, activeTag, query, lang]);

  const totalPages = Math.max(1, Math.ceil(visibleArticles.length / ARTICLES_PER_PAGE));

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTag, query]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedArticles = useMemo(() => {
    const start = (currentPage - 1) * ARTICLES_PER_PAGE;
    return visibleArticles.slice(start, start + ARTICLES_PER_PAGE);
  }, [visibleArticles, currentPage]);

  const goToPage = (page: number) => {
    const clamped = Math.min(totalPages, Math.max(1, page));
    setCurrentPage(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <section className="panel-card has-tab !p-5 sm:!p-6" aria-labelledby="thoughts-heading">
        <span className="panel-tab" aria-hidden="true">
          thoughts
        </span>

        {/* Header harmonized with Home palette & spacing */}
        <div className="pb-5 mb-6 border-b border-dashed border-surface1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 id="thoughts-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text">
              thoughts
            </h1>
            <p className="text-xs sm:text-sm text-subtext0 font-mono">
              {lang === 'fr'
                ? "notes courtes, retours d'expérience & réflexions tech"
                : 'short notes, project write-ups & tech thoughts'}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="size-3.5 text-overlay1 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'fr' ? 'Filtrer...' : 'Filter...'}
                aria-label={lang === 'fr' ? 'Rechercher dans les articles' : 'Search articles'}
                className="pl-8 pr-3 py-1 text-xs font-mono rounded-md bg-mantle border border-surface0 text-text placeholder:text-overlay0 focus:outline-none focus:border-peach w-44"
              />
            </div>

            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={activeTag === tag}
                onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors inline-flex items-center gap-1 cursor-pointer ${
                  activeTag === tag
                    ? 'bg-peach text-crust border-peach font-semibold'
                    : 'bg-mantle/70 text-subtext0 border-surface0 hover:border-peach/50'
                }`}
              >
                <Tag className="size-3" aria-hidden="true" />
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Continuous micro-blog article flow */}
        {paginatedArticles.length === 0 ? (
          <div className="text-center py-10 text-subtext0 font-mono text-sm">
            {lang === 'fr'
              ? 'Aucun article ne correspond à ta recherche.'
              : 'No articles match your filter.'}
          </div>
        ) : (
          <div className="mblog-feed">
            {paginatedArticles.map((article) => {
              const anchorId = `${article.date}-${article.slug || article.id}`;
              const fallbackLang: Lang = lang === 'fr' ? 'en' : 'fr';
              const title =
                article.title[lang]?.trim() || article.title[fallbackLang]?.trim() || 'Untitled';
              const content =
                article.content[lang]?.trim() || article.content[fallbackLang]?.trim() || '';
              const isFallback =
                !article.content[lang]?.trim() && Boolean(article.content[fallbackLang]?.trim());

              return (
                <article key={article.id} id={anchorId}>
                  <header className="mb-3.5">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text leading-snug">
                      <a href={`#${anchorId}`} className="hover:text-peach transition-colors">
                        {title}
                      </a>
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1.5">
                      <time dateTime={article.date} className="font-mono text-xs text-subtext0">
                        {formatArticleDate(article.date, lang)}
                      </time>
                      {isFallback && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface0 text-overlay2 uppercase">
                          {fallbackLang}
                        </span>
                      )}
                      {article.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {article.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                              className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface0/60 text-lavender border border-surface1/50 hover:border-peach/50 hover:text-peach transition-colors cursor-pointer"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </header>

                  <MarkdownRenderer content={content} />
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination (shown when > 4 articles) */}
        {visibleArticles.length > ARTICLES_PER_PAGE && (
          <nav
            aria-label={lang === 'fr' ? 'Pagination des articles' : 'Articles pagination'}
            className="mt-8 pt-5 border-t border-dashed border-surface1 flex flex-wrap items-center justify-between gap-3 font-mono text-xs"
          >
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
              className="px-3 py-1.5 rounded-md bg-mantle border border-surface0 text-text hover:border-peach/60 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              <span>{lang === 'fr' ? 'Précédent' : 'Previous'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  aria-current={pageNum === currentPage ? 'page' : undefined}
                  onClick={() => goToPage(pageNum)}
                  className={`size-8 rounded-md border transition-colors cursor-pointer ${
                    pageNum === currentPage
                      ? 'bg-peach text-crust border-peach font-bold'
                      : 'bg-mantle text-subtext0 border-surface0 hover:border-peach/50 hover:text-text'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => goToPage(currentPage + 1)}
              className="px-3 py-1.5 rounded-md bg-mantle border border-surface0 text-text hover:border-peach/60 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>{lang === 'fr' ? 'Suivant' : 'Next'}</span>
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
