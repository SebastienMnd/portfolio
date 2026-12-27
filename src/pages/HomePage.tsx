import { useMemo, useState } from 'react';
import { Briefcase, ExternalLink, Github, GraduationCap, MapPin, Star, Tag } from 'lucide-react';
import { AgeCounter } from '../components/AgeCounter';
import { usePortfolio } from '../context/PortfolioContext';

const LANGUAGE_COLORS: Record<string, string> = {
  JavaScript: 'bg-yellow',
  TypeScript: 'bg-blue',
  'HTML / CSS': 'bg-peach',
  CSS: 'bg-lavender',
  SQL: 'bg-teal',
  Java: 'bg-red',
  C: 'bg-sapphire',
  Python: 'bg-green',
  Markdown: 'bg-overlay1'
};

export function HomePage() {
  const {
    state: { profile },
    lang,
    loading
  } = usePortfolio();
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    profile.projects.forEach((p) => {
      p.topics.forEach((t) => set.add(t));
      if (p.language) set.add(p.language.toLowerCase());
    });
    return Array.from(set).sort();
  }, [profile.projects]);

  const filteredProjects = useMemo(() => {
    if (!selectedTag) return profile.projects;
    return profile.projects.filter(
      (p) =>
        p.topics.includes(selectedTag) ||
        p.language.toLowerCase() === selectedTag.toLowerCase()
    );
  }, [profile.projects, selectedTag]);

  return (
    <div className="space-y-6">
      {/* About section */}
      <section className="panel-card has-tab text-[0.95rem] space-y-3">
        <span className="panel-tab" aria-hidden="true">
          {lang === 'fr' ? 'à propos' : 'about'}
        </span>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl font-bold text-text">
            {profile.name}{' '}
            <span className="font-mono text-sm font-medium text-peach">@{profile.handle}</span>
          </h1>
          <span className="text-xs font-mono text-subtext0">
            <AgeCounter birthIso={profile.birthIso} /> {lang === 'fr' ? 'ans' : 'years old'}
          </span>
        </div>

        <div className="space-y-2.5 text-subtext1 leading-relaxed">
          {profile.aboutParagraphs[lang].map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {profile.badges.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {profile.badges.map((badge, idx) => (
              <span
                key={idx}
                data-tooltip={badge.tooltip[lang]}
                className="text-xs font-medium rounded bg-peach/15 text-peach border border-peach/30 px-2.5 py-1 inline-flex items-center gap-1.5"
              >
                {idx === 0 && <MapPin className="size-3.5" aria-hidden="true" />}
                {badge.label[lang]}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Tools section */}
      <section className="panel-card has-tab">
        <span className="panel-tab" aria-hidden="true">
          {lang === 'fr' ? 'outils' : 'tools'}
        </span>
        <h2 className="sr-only">{lang === 'fr' ? 'Langages et frameworks' : 'Languages and frameworks'}</h2>

        <div className="flex items-center gap-2 text-overlay1 text-xs font-medium uppercase tracking-wider mb-2.5">
          <hr className="w-4 border-surface0" />
          <span>{lang === 'fr' ? 'langages' : 'languages'}</span>
          <hr className="grow border-surface0" />
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {profile.languages.map((l) => (
            <span
              key={l}
              className="bg-surface0/40 border border-surface1/70 rounded-md px-2.5 py-1 text-sm text-text inline-flex items-center gap-2 shadow-xs"
            >
              <span
                className={`size-2.5 rounded-full ${LANGUAGE_COLORS[l] ?? 'bg-peach'}`}
                aria-hidden="true"
              />
              {l}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 text-overlay1 text-xs font-medium uppercase tracking-wider mb-2.5">
          <hr className="w-4 border-surface0" />
          <span>{lang === 'fr' ? 'frameworks & outils' : 'frameworks & tools'}</span>
          <hr className="grow border-surface0" />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {profile.frameworks.map((fw) => (
            <span
              key={fw}
              className="bg-surface0/40 border border-surface1/70 rounded-md px-2.5 py-1 text-sm text-text inline-flex items-center gap-1.5 shadow-xs"
            >
              <span className="size-1.5 rounded-full bg-lavender" aria-hidden="true" />
              {fw}
            </span>
          ))}
        </div>
      </section>

      {/* Parcours / CV section */}
      {profile.experiences.length > 0 && (
        <section className="panel-card has-tab">
          <span className="panel-tab" aria-hidden="true">
            {lang === 'fr' ? 'parcours' : 'experience'}
          </span>
          <h2 className="sr-only">
            {lang === 'fr' ? 'Expériences professionnelles et formation' : 'Experience and education'}
          </h2>

          <ol className="space-y-3.5">
            {profile.experiences.map((exp) => (
              <li
                key={exp.id}
                className="relative pl-6 border-l border-surface1/70 last:border-l-transparent"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-2.5 top-0.5 size-5 rounded-full flex items-center justify-center border ${
                    exp.type === 'work'
                      ? 'bg-base-darker border-peach text-peach'
                      : 'bg-base-darker border-lavender text-lavender'
                  }`}
                >
                  {exp.type === 'work' ? (
                    <Briefcase className="size-3" />
                  ) : (
                    <GraduationCap className="size-3" />
                  )}
                </span>

                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <h3 className="font-semibold text-sm text-text">{exp.role[lang]}</h3>
                  <span className="font-mono text-xs text-overlay2">{exp.period[lang]}</span>
                </div>
                <p className="text-xs text-peach font-medium">
                  {exp.organization}
                  {exp.location ? ` · ${exp.location}` : ''}
                </p>
                {exp.highlights[lang].length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-xs text-subtext0 list-disc pl-4">
                    {exp.highlights[lang].map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Projects divider */}
      <div className="flex items-center gap-4 text-subtext0 text-sm font-medium pt-1">
        <hr className="grow border-surface1" />
        <h2>{lang === 'fr' ? 'projets' : 'projects'}</h2>
        <hr className="grow border-surface1" />
      </div>

      {/* Tag filter bar */}
      {allTags.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={lang === 'fr' ? 'Filtrer les projets par tag' : 'Filter projects by tag'}
        >
          <button
            type="button"
            onClick={() => setSelectedTag(null)}
            className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
              selectedTag === null
                ? 'bg-peach text-crust border-peach font-semibold'
                : 'bg-base-darker text-subtext0 border-surface0 hover:border-peach/50'
            }`}
          >
            {lang === 'fr' ? 'tous' : 'all'} ({profile.projects.length})
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors inline-flex items-center gap-1 cursor-pointer ${
                selectedTag === tag
                  ? 'bg-peach text-crust border-peach font-semibold'
                  : 'bg-base-darker text-subtext0 border-surface0 hover:border-peach/50'
              }`}
            >
              <Tag className="size-3" aria-hidden="true" />
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* Projects grid */}
      {loading && filteredProjects.length === 0 ? (
        <p className="text-center font-mono text-xs text-subtext0 py-6">
          {lang === 'fr' ? 'Chargement des dépôts GitHub...' : 'Loading GitHub repositories...'}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredProjects.map((project) => (
          <article
            key={project.id}
            className="panel-card flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-peach/50"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <h3 className="font-semibold text-lg text-text truncate" title={project.name}>
                  {project.name}
                </h3>
                {project.year && (
                  <span className="shrink-0 bg-peach text-crust px-2 py-0.5 rounded-full text-xs font-semibold font-mono">
                    {project.year}
                  </span>
                )}
              </div>

              <p className="text-sm text-subtext0 mb-3 leading-relaxed">
                {project.description[lang] || project.description.fr}
              </p>

              {project.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {project.topics.map((topic) => (
                    <span
                      key={topic}
                      className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface0/60 text-lavender border border-surface1/50"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-5 text-xs text-subtext1 mb-3">
                <span className="inline-flex items-center gap-1 font-mono">
                  <Star className="size-3.5 text-yellow fill-yellow" aria-hidden="true" />
                  {project.stars}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`size-2.5 rounded-full ${
                      LANGUAGE_COLORS[project.language] ?? 'bg-overlay0'
                    }`}
                    aria-hidden="true"
                  />
                  {project.language}
                </span>
              </div>

              <hr className="border-surface0 mb-3" />

              <div className={`grid gap-2 ${project.websiteUrl ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <a
                  href={project.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-surface0/50 border border-surface1/60 text-subtext1 hover:text-text hover:border-peach/50 font-medium py-1.5 px-3 rounded-md flex justify-center items-center gap-2 text-xs transition-colors"
                >
                  <Github className="size-3.5" aria-hidden="true" />
                  Source
                </a>

                {project.websiteUrl && (
                  <a
                    href={project.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-peach/15 border border-peach/45 text-peach hover:bg-peach hover:text-crust font-medium py-1.5 px-3 rounded-md flex justify-center items-center gap-2 text-xs transition-colors"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      )}
    </div>
  );
}
