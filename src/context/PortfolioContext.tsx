import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_PORTFOLIO_STATE } from '../data/defaultData';
import type { Article, Lang, PortfolioState, ProfileData } from '../types';

const LANG_KEY = 'portfolio_lang';

interface PortfolioContextValue {
  state: PortfolioState;
  lang: Lang;
  loading: boolean;
  storageMode: string;
  githubSource: string;
  authenticated: boolean;
  authUsername: string | null;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  refreshPortfolio: () => Promise<void>;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updater: (prev: ProfileData) => ProfileData) => void;
  saveProfileToServer: (profile?: ProfileData) => Promise<{ ok: boolean; error?: string }>;
  addArticle: (article: Omit<Article, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateArticle: (id: string, patch: Partial<Omit<Article, 'id'>>) => Promise<{ ok: boolean; error?: string }>;
  deleteArticle: (id: string) => Promise<{ ok: boolean; error?: string }>;
  uploadCvPdf: (file: File, targetLang: Lang) => Promise<{ ok: boolean; error?: string }>;
  syncGithubRepos: () => Promise<{ synced: number; error?: string }>;
  exportJson: () => string;
  importJson: (raw: string) => Promise<{ ok: boolean; error?: string }>;
  resetDefaults: () => Promise<{ ok: boolean; error?: string }>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

function loadInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return 'fr';
}

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PortfolioState>(DEFAULT_PORTFOLIO_STATE);
  const [lang, setLangState] = useState<Lang>(loadInitialLang);
  const [loading, setLoading] = useState(true);
  const [storageMode, setStorageMode] = useState<string>('loading');
  const [githubSource, setGithubSource] = useState<string>('loading');
  const [authenticated, setAuthenticated] = useState(false);
  const [authUsername, setAuthUsername] = useState<string | null>(null);

  const refreshPortfolio = useCallback(async (includeAuthCheck = false) => {
    try {
      const shouldCheckAuth =
        includeAuthCheck ||
        (typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/admin');

      const [portRes, authRes] = await Promise.all([
        fetch('/api/portfolio', { credentials: 'include' }),
        shouldCheckAuth ? fetch('/api/auth/me', { credentials: 'include' }) : Promise.resolve(null)
      ]);

      if (authRes && authRes.ok) {
        const authData = (await authRes.json()) as {
          authenticated: boolean;
          username: string | null;
          storage?: string;
        };
        setAuthenticated(Boolean(authData.authenticated));
        setAuthUsername(authData.username ?? null);
        if (authData.storage) setStorageMode(authData.storage);
      }

      if (portRes.ok) {
        const data = (await portRes.json()) as {
          profile: ProfileData;
          articles: Article[];
          meta?: { storage?: string; githubSource?: string };
        };
        if (data.profile && Array.isArray(data.articles)) {
          setState({ profile: data.profile, articles: data.articles });
        }
        if (data.meta?.storage) setStorageMode(data.meta.storage);
        if (data.meta?.githubSource) setGithubSource(data.meta.githubSource);
      }
    } catch {
      setStorageMode('offline');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPortfolio();
  }, [refreshPortfolio]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setLang = (next: Lang) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'fr' ? 'en' : 'fr'));

  const login = async (username: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password })
      });
      const data = (await res.json()) as { authenticated?: boolean; username?: string; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error || 'Identifiants invalides.' };
      }
      setAuthenticated(true);
      setAuthUsername(data.username || username);
      await refreshPortfolio(true);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Impossible de contacter le serveur backend.' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore
    }
    setAuthenticated(false);
    setAuthUsername(null);
    await refreshPortfolio();
  };

  const updateProfile = (updater: (prev: ProfileData) => ProfileData) => {
    setState((prev) => ({
      ...prev,
      profile: updater(prev.profile)
    }));
  };

  const saveProfileToServer = async (profileOverride?: ProfileData) => {
    const targetProfile = profileOverride ?? state.profile;
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ profile: targetProfile })
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: err.error || `HTTP ${res.status}` };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erreur réseau lors de la sauvegarde.' };
    }
  };

  const addArticle = async (article: Omit<Article, 'id'>) => {
    try {
      const res = await fetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(article)
      });
      const data = (await res.json()) as { article?: Article; error?: string };
      if (!res.ok || !data.article) {
        return { ok: false, error: data.error || `HTTP ${res.status}` };
      }
      setState((prev) => ({
        ...prev,
        articles: [data.article!, ...prev.articles]
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erreur réseau lors de la création.' };
    }
  };

  const updateArticle = async (id: string, patch: Partial<Omit<Article, 'id'>>) => {
    try {
      const res = await fetch(`/api/admin/articles/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(patch)
      });
      const data = (await res.json()) as { article?: Article; error?: string };
      if (!res.ok || !data.article) {
        return { ok: false, error: data.error || `HTTP ${res.status}` };
      }
      setState((prev) => ({
        ...prev,
        articles: prev.articles.map((a) => (a.id === id ? data.article! : a))
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erreur réseau lors de la mise à jour.' };
    }
  };

  const deleteArticle = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/articles/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: data.error || `HTTP ${res.status}` };
      }
      setState((prev) => ({
        ...prev,
        articles: prev.articles.filter((a) => a.id !== id)
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erreur réseau lors de la suppression.' };
    }
  };

  const uploadCvPdf = async (file: File, targetLang: Lang) => {
    try {
      const formData = new FormData();
      formData.append('cv', file);
      const res = await fetch(`/api/admin/cv?lang=${targetLang}`, {
        method: 'POST',
        credentials: 'include',
        body: formData
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error || `HTTP ${res.status}` };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Erreur réseau lors de l'envoi du CV." };
    }
  };

  const syncGithubRepos = async (): Promise<{ synced: number; error?: string }> => {
    try {
      const res = await fetch('/api/admin/github-refresh', {
        method: 'POST',
        credentials: 'include'
      });
      const data = (await res.json()) as {
        synced?: number;
        source?: string;
        profile?: ProfileData;
        error?: string;
      };
      if (!res.ok) {
        return { synced: 0, error: data.error || `HTTP ${res.status}` };
      }
      if (data.profile) {
        setState((prev) => ({ ...prev, profile: data.profile! }));
      }
      if (data.source) setGithubSource(data.source);
      return { synced: data.synced ?? 0 };
    } catch (err) {
      return {
        synced: 0,
        error: err instanceof Error ? err.message : 'Erreur réseau lors de la synchronisation.'
      };
    }
  };

  const exportJson = () => JSON.stringify(state, null, 2);

  const importJson = async (raw: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const parsed = JSON.parse(raw) as PortfolioState;
      if (!parsed || !parsed.profile || !Array.isArray(parsed.articles)) {
        return { ok: false, error: 'Format JSON invalide (profile & articles requis).' };
      }
      await saveProfileToServer(parsed.profile);
      setState(parsed);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Impossible de parser le JSON fourni.' };
    }
  };

  const resetDefaults = async () => {
    try {
      const res = await fetch('/api/admin/reset', { method: 'POST', credentials: 'include' });
      if (!res.ok) {
        return { ok: false, error: `HTTP ${res.status}` };
      }
      await refreshPortfolio();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erreur réseau lors de la réinitialisation.' };
    }
  };

  return (
    <PortfolioContext.Provider
      value={{
        state,
        lang,
        loading,
        storageMode,
        githubSource,
        authenticated,
        authUsername,
        setLang,
        toggleLang,
        refreshPortfolio,
        login,
        logout,
        updateProfile,
        saveProfileToServer,
        addArticle,
        updateArticle,
        deleteArticle,
        uploadCvPdf,
        syncGithubRepos,
        exportJson,
        importJson,
        resetDefaults
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
