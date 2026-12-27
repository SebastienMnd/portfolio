import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { usePortfolio } from '../context/PortfolioContext';
import type { Lang } from '../types';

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

  return (
    <div className="pt-2 pb-4">
      {/* razv.xyz/mblog inspired minimal header — no admin link exposed */}
      <div className="text-center mb-8 pb-6 border-b border-dashed border-surface1">
        <h1 className="text-4xl font-extrabold tracking-tight text-text">thoughts</h1>
        <p className="text-sm text-subtext0 font-mono mt-1.5">
          {lang === 'fr'
            ? "notes courtes, retours d'expérience & réflexions tech"
            : 'short notes, project write-ups & tech thoughts'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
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
              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
              className={`text-xs font-mono px-2 py-1 rounded border transition-colors cursor-pointer ${
                activeTag === tag
                  ? 'bg-peach text-crust border-peach font-semibold'
                  : 'bg-transparent text-subtext0 border-surface1 hover:border-peach/60'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>

      {/* Continuous unboxed micro-blog feed */}
      {visibleArticles.length === 0 ? (
        <div className="text-center py-12 text-subtext0 font-mono text-sm">
          {lang === 'fr' ? 'Aucun article ne correspond à ta recherche.' : 'No articles match your filter.'}
        </div>
      ) : (
        <div className="mblog-feed">
          {visibleArticles.map((article) => {
            const anchorId = `${article.date}-${article.slug || article.id}`;
            const fallbackLang: Lang = lang === 'fr' ? 'en' : 'fr';
            const title = article.title[lang]?.trim() || article.title[fallbackLang]?.trim() || 'Untitled';
            const content = article.content[lang]?.trim() || article.content[fallbackLang]?.trim() || '';
            const isFallback = !article.content[lang]?.trim() && Boolean(article.content[fallbackLang]?.trim());

            return (
              <article key={article.id} id={anchorId}>
                <header className="mb-4">
                  <h2 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-text leading-tight">
                    <a href={`#${anchorId}`} className="hover:text-peach transition-colors">
                      {title}
                    </a>
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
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
                            className="font-mono text-[11px] text-lavender hover:text-peach transition-colors cursor-pointer"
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
    </div>
  );
}
