const DEFAULT_TTL_MS = Number(process.env.GITHUB_CACHE_TTL_MIN || 15) * 60 * 1000;

let cache = {
  username: null,
  fetchedAt: 0,
  repos: null,
  languages: []
};

export async function fetchLiveGithubRepos(username, forceRefresh = false) {
  const cleanUser = (username || 'SebastienMnd').trim();
  const now = Date.now();

  if (
    !forceRefresh &&
    cache.repos &&
    cache.username === cleanUser &&
    now - cache.fetchedAt < DEFAULT_TTL_MS
  ) {
    return {
      repos: cache.repos,
      languages: cache.languages,
      fetchedAt: new Date(cache.fetchedAt).toISOString(),
      source: 'github-cache'
    };
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'sebastienmnd-portfolio-server',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?per_page=100&sort=created&direction=desc`,
      { headers, signal: AbortSignal.timeout(6000) }
    );

    if (!res.ok) {
      throw new Error(`GitHub API HTTP ${res.status}`);
    }

    const rawRepos = await res.json();
    if (!Array.isArray(rawRepos)) {
      throw new Error('Unexpected GitHub API payload');
    }

    const publicRepos = rawRepos
      .filter((r) => !r.fork && !r.archived)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((r) => ({
        id: `gh-${r.id}`,
        name: r.name,
        description: r.description || '',
        sourceUrl: r.html_url,
        websiteUrl: r.homepage && r.homepage.trim() ? r.homepage.trim() : undefined,
        language: r.language || 'Markdown',
        stars: Number(r.stargazers_count || 0),
        year: r.created_at ? new Date(r.created_at).getFullYear() : undefined,
        createdAt: r.created_at || undefined,
        topics: Array.isArray(r.topics) ? r.topics.map((t) => String(t).toLowerCase()) : []
      }));

    const languages = Array.from(
      new Set(
        publicRepos
          .map((r) => r.language)
          .filter((l) => Boolean(l) && l !== 'Markdown')
      )
    );

    cache = {
      username: cleanUser,
      fetchedAt: now,
      repos: publicRepos,
      languages
    };

    return {
      repos: publicRepos,
      languages,
      fetchedAt: new Date(now).toISOString(),
      source: 'github-live'
    };
  } catch (err) {
    console.warn(`[GITHUB] Live fetch failed (${err.message})`);
    if (cache.repos && cache.username === cleanUser) {
      return {
        repos: cache.repos,
        languages: cache.languages,
        fetchedAt: new Date(cache.fetchedAt).toISOString(),
        source: 'github-stale-cache'
      };
    }
    return {
      repos: null,
      languages: [],
      fetchedAt: null,
      source: 'fallback-db'
    };
  }
}

/**
 * Merge live GitHub repositories into the stored profile:
 * - Source of truth for repo list, stars, language, URLs, and GitHub topics is GitHub API
 * - Preserves optional custom English descriptions stored in DB for matching repos
 */
export function mergeGithubIntoProfile(profile, githubResult) {
  if (!githubResult || !Array.isArray(githubResult.repos)) {
    return profile;
  }

  const storedByName = new Map(
    (profile.projects || []).map((p) => [p.name.toLowerCase(), p])
  );

  const liveProjects = githubResult.repos.map((gh) => {
    const stored = storedByName.get(gh.name.toLowerCase());
    return {
      id: gh.id,
      name: gh.name,
      description: {
        fr: gh.description || stored?.description?.fr || 'Dépôt public GitHub.',
        en: stored?.description?.en || gh.description || 'Public GitHub repository.'
      },
      sourceUrl: gh.sourceUrl,
      websiteUrl: gh.websiteUrl,
      language: gh.language,
      stars: gh.stars,
      year: gh.year,
      topics: gh.topics // 100% live GitHub topics/tags!
    };
  });

  const mergedLanguages = Array.from(
    new Set([...(githubResult.languages || []), ...(profile.languages || [])])
  );

  return {
    ...profile,
    languages: mergedLanguages,
    projects: liveProjects
  };
}
