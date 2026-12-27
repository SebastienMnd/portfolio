import { useRef, useState } from 'react';
import {
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileUp,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Upload
} from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { usePortfolio } from '../context/PortfolioContext';
import type { Article, ExperienceItem, Lang, ProjectItem } from '../types';

type AdminTab = 'articles' | 'home' | 'cv';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const EMPTY_ARTICLE_DRAFT = (): Omit<Article, 'id'> => ({
  title: { fr: '', en: '' },
  slug: '',
  date: new Date().toISOString().slice(0, 10),
  tags: [],
  published: true,
  content: { fr: '', en: '' }
});

export function AdminPage() {
  const {
    state,
    lang,
    storageMode,
    authenticated,
    authUsername,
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
  } = usePortfolio();

  // Login form state
  const [usernameInput, setUsernameInput] = useState('admin');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Admin panel state
  const [activeTab, setActiveTab] = useState<AdminTab>('articles');
  const [editLang, setEditLang] = useState<Lang>('fr');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [cvVersion, setCvVersion] = useState(() => Date.now());

  // Article editor state
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [articleDraft, setArticleDraft] = useState<Omit<Article, 'id'>>(EMPTY_ARTICLE_DRAFT);
  const [tagsInput, setTagsInput] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  // Confirmation dialog state
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pendingAction, setPendingAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cvInputRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 4000);
  };

  const askConfirm = (title: string, message: string, onConfirm: () => void | Promise<void>) => {
    setPendingAction({ title, message, onConfirm });
    dialogRef.current?.showModal();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    const res = await login(usernameInput.trim(), passwordInput);
    setLoggingIn(false);
    if (!res.ok) {
      setLoginError(res.error || 'Identifiants invalides.');
      return;
    }
    setPasswordInput('');
  };

  // --- LOGIN GATE ---
  if (!authenticated) {
    return (
      <section className="panel-card has-tab max-w-md mx-auto mt-8">
        <span className="panel-tab" aria-hidden="true">
          admin · auth
        </span>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-lg bg-peach/15 text-peach border border-peach/30">
            <Lock className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-text">
              {lang === 'fr' ? 'Accès administrateur' : 'Admin login'}
            </h1>
            <p className="text-xs text-subtext0 font-mono">
              scrypt hash · HttpOnly session · {storageMode}
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label htmlFor="admin-user" className="block text-xs font-mono text-subtext0 mb-1">
              {lang === 'fr' ? 'Identifiant' : 'Username'}
            </label>
            <input
              id="admin-user"
              type="text"
              autoComplete="username"
              required
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-xs font-mono text-subtext0 mb-1">
              {lang === 'fr' ? 'Mot de passe' : 'Password'}
            </label>
            <input
              id="admin-pass"
              type="password"
              autoComplete="current-password"
              required
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-sm font-mono rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
            />
          </div>

          {loginError && (
            <p role="alert" className="text-xs font-mono px-3 py-2 rounded bg-red/15 border border-red/40 text-red">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full py-2 text-sm font-semibold rounded-md bg-peach text-crust hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
          >
            {loggingIn
              ? lang === 'fr'
                ? 'Vérification...'
                : 'Signing in...'
              : lang === 'fr'
                ? 'Se connecter'
                : 'Sign in'}
          </button>
        </form>
      </section>
    );
  }

  // --- Article CRUD ---
  const startNewArticle = () => {
    setEditingArticleId(null);
    setArticleDraft(EMPTY_ARTICLE_DRAFT());
    setTagsInput('');
    setPreviewMode(false);
  };

  const startEditArticle = (article: Article) => {
    setEditingArticleId(article.id);
    setArticleDraft({
      title: { ...article.title },
      slug: article.slug,
      date: article.date,
      tags: article.tags,
      published: article.published,
      content: { ...article.content }
    });
    setTagsInput(article.tags.join(', '));
    setPreviewMode(false);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasTitle = articleDraft.title.fr.trim() || articleDraft.title.en.trim();
    const hasContent = articleDraft.content.fr.trim() || articleDraft.content.en.trim();
    if (!hasTitle || !hasContent) {
      notify(lang === 'fr' ? 'Titre et contenu requis (FR ou EN).' : 'Title and content required (FR or EN).');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const primaryTitle = articleDraft.title.fr.trim() || articleDraft.title.en.trim();
    const payload: Omit<Article, 'id'> = {
      ...articleDraft,
      title: {
        fr: articleDraft.title.fr.trim(),
        en: articleDraft.title.en.trim()
      },
      content: {
        fr: articleDraft.content.fr.trim(),
        en: articleDraft.content.en.trim()
      },
      slug: articleDraft.slug.trim() || slugify(primaryTitle),
      tags: parsedTags
    };

    const res = editingArticleId
      ? await updateArticle(editingArticleId, payload)
      : await addArticle(payload);

    if (!res.ok) {
      notify(res.error || 'Erreur serveur.');
      return;
    }

    notify(
      editingArticleId
        ? lang === 'fr'
          ? 'Article enregistré en base de données.'
          : 'Article updated in database.'
        : lang === 'fr'
          ? 'Nouvel article enregistré en base de données.'
          : 'New article saved to database.'
    );
    startNewArticle();
  };

  const handlePersistProfile = async () => {
    setSavingProfile(true);
    const res = await saveProfileToServer();
    setSavingProfile(false);
    notify(
      res.ok
        ? lang === 'fr'
          ? 'Page Home sauvegardée en base de données.'
          : 'Home profile saved to database.'
        : res.error || 'Erreur lors de la sauvegarde.'
    );
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCv(true);
    const res = await uploadCvPdf(file, editLang);
    setUploadingCv(false);
    e.target.value = '';
    if (res.ok) {
      setCvVersion(Date.now());
      notify(
        lang === 'fr'
          ? `Nouveau CV PDF (${editLang.toUpperCase()}) enregistré !`
          : `New PDF Resume (${editLang.toUpperCase()}) uploaded!`
      );
    } else {
      notify(res.error || 'Erreur upload CV.');
    }
  };

  const handleSyncGithub = async () => {
    setSyncing(true);
    const res = await syncGithubRepos();
    setSyncing(false);
    notify(
      res.error
        ? res.error
        : lang === 'fr'
          ? `${res.synced} dépôts synchronisés et sauvegardés.`
          : `${res.synced} repos synced and saved.`
    );
  };

  const handleExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-sebastienmnd-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(lang === 'fr' ? 'Sauvegarde JSON téléchargée.' : 'JSON backup downloaded.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await importJson(String(reader.result ?? ''));
      notify(res.ok ? 'Données importées !' : res.error ?? "Erreur d'import.");
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const addNewProject = () => {
    const newProj: ProjectItem = {
      id: `proj-${Date.now()}`,
      name: 'nouveau-projet',
      description: { fr: 'Description en français.', en: 'Description in English.' },
      sourceUrl: `https://github.com/${state.profile.socials.githubUsername}`,
      language: 'JavaScript',
      stars: 0,
      year: new Date().getFullYear(),
      topics: []
    };
    updateProfile((prev) => ({ ...prev, projects: [newProj, ...prev.projects] }));
  };

  const addNewExperience = () => {
    const newExp: ExperienceItem = {
      id: `exp-${Date.now()}`,
      period: { fr: '2026', en: '2026' },
      role: { fr: 'Nouveau poste / formation', en: 'New role / degree' },
      organization: 'Organisation',
      location: 'France',
      highlights: { fr: ['Description'], en: ['Highlight'] },
      type: 'work'
    };
    updateProfile((prev) => ({ ...prev, experiences: [newExp, ...prev.experiences] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Global actions */}
      <section className="panel-card has-tab">
        <span className="panel-tab" aria-hidden="true">
          admin · {authUsername}
        </span>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-text">
              {lang === 'fr' ? 'Administration du portfolio' : 'Portfolio administration'}
            </h1>
            <p className="text-xs text-subtext0 mt-0.5 inline-flex items-center gap-1.5 font-mono">
              <Database className="size-3.5 text-peach" aria-hidden="true" />
              <span>
                Stockage : <strong className="text-text">{storageMode}</strong>
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="text-xs font-medium px-2.5 py-1.5 rounded-md bg-surface0/60 border border-surface1 hover:border-peach text-text inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Export
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs font-medium px-2.5 py-1.5 rounded-md bg-surface0/60 border border-surface1 hover:border-blue text-text inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="size-3.5" aria-hidden="true" />
              Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() =>
                askConfirm(
                  lang === 'fr' ? 'Réinitialiser la base ?' : 'Reset database?',
                  lang === 'fr'
                    ? 'Remplace le profil et les articles par les données par défaut.'
                    : 'Replaces profile and articles with default seed data.',
                  async () => {
                    const res = await resetDefaults();
                    startNewArticle();
                    notify(res.ok ? 'Données réinitialisées.' : res.error || 'Erreur.');
                  }
                )
              }
              className="text-xs font-medium px-2.5 py-1.5 rounded-md bg-surface0/60 border border-surface1 hover:border-red text-subtext1 hover:text-red inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="text-xs font-medium px-2.5 py-1.5 rounded-md bg-red/15 border border-red/40 hover:bg-red hover:text-crust text-red inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              {lang === 'fr' ? 'Déconnexion' : 'Logout'}
            </button>
          </div>
        </div>

        {feedback && (
          <p
            role="status"
            className="mt-3 text-xs font-mono px-3 py-2 rounded-md bg-green/15 border border-green/40 text-green"
          >
            {feedback}
          </p>
        )}

        {/* Sub-tabs + Editing language selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-surface0">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('articles')}
              className={`text-xs font-semibold px-3.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                activeTab === 'articles'
                  ? 'bg-peach text-crust'
                  : 'bg-mantle text-subtext0 hover:text-text border border-surface0'
              }`}
            >
              Thoughts ({state.articles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`text-xs font-semibold px-3.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-peach text-crust'
                  : 'bg-mantle text-subtext0 hover:text-text border border-surface0'
              }`}
            >
              {lang === 'fr' ? 'Page Home & Profil' : 'Home & Profile'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cv')}
              className={`text-xs font-semibold px-3.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                activeTab === 'cv'
                  ? 'bg-peach text-crust'
                  : 'bg-mantle text-subtext0 hover:text-text border border-surface0'
              }`}
            >
              CV (PDF)
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="text-subtext0">{lang === 'fr' ? 'Édition :' : 'Editing:'}</span>
            {(['fr', 'en'] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setEditLang(code)}
                className={`px-2.5 py-1 rounded border uppercase font-bold cursor-pointer ${
                  editLang === code
                    ? 'bg-lavender text-crust border-lavender'
                    : 'bg-mantle text-subtext0 border-surface0 hover:text-text'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* TAB 1: ARTICLES CRUD */}
      {activeTab === 'articles' && (
        <div className="space-y-6">
          <section className="panel-card has-tab">
            <span className="panel-tab" aria-hidden="true">
              {editingArticleId
                ? `modifier article (${editLang.toUpperCase()})`
                : `nouvel article (${editLang.toUpperCase()})`}
            </span>

            <form onSubmit={handleSaveArticle} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="art-title" className="block text-xs font-mono text-subtext0 mb-1">
                    {editLang === 'fr' ? 'Titre (FR)' : 'Title (EN)'}
                  </label>
                  <input
                    id="art-title"
                    type="text"
                    value={articleDraft.title[editLang]}
                    onChange={(e) =>
                      setArticleDraft({
                        ...articleDraft,
                        title: { ...articleDraft.title, [editLang]: e.target.value }
                      })
                    }
                    placeholder={editLang === 'fr' ? 'Titre en français' : 'Title in English'}
                    className="w-full px-3 py-1.5 text-sm rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
                  />
                </div>
                <div>
                  <label htmlFor="art-date" className="block text-xs font-mono text-subtext0 mb-1">
                    Date
                  </label>
                  <input
                    id="art-date"
                    type="date"
                    required
                    value={articleDraft.date}
                    onChange={(e) => setArticleDraft({ ...articleDraft, date: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm font-mono rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label htmlFor="art-tags" className="block text-xs font-mono text-subtext0 mb-1">
                    Tags (virgules)
                  </label>
                  <input
                    id="art-tags"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="react, web, notes"
                    className="w-full px-3 py-1.5 text-sm font-mono rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-mono text-text py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={articleDraft.published}
                    onChange={(e) =>
                      setArticleDraft({ ...articleDraft, published: e.target.checked })
                    }
                    className="accent-peach size-4"
                  />
                  {lang === 'fr' ? 'Publié sur /thoughts' : 'Published on /thoughts'}
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="art-content" className="text-xs font-mono text-subtext0">
                    {editLang === 'fr' ? 'Contenu Markdown (FR)' : 'Markdown Content (EN)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setPreviewMode(!previewMode)}
                    className="text-xs font-mono text-lavender hover:text-peach inline-flex items-center gap-1 cursor-pointer"
                  >
                    {previewMode ? (
                      <>
                        <Edit3 className="size-3" /> {lang === 'fr' ? 'Éditer' : 'Edit'}
                      </>
                    ) : (
                      <>
                        <Eye className="size-3" /> {lang === 'fr' ? 'Aperçu' : 'Preview'} ({editLang.toUpperCase()})
                      </>
                    )}
                  </button>
                </div>

                {previewMode ? (
                  <div className="min-h-44 p-4 rounded-md bg-mantle border border-surface0">
                    <MarkdownRenderer
                      content={articleDraft.content[editLang] || '*Rien à prévisualiser...*'}
                    />
                  </div>
                ) : (
                  <textarea
                    id="art-content"
                    rows={8}
                    value={articleDraft.content[editLang]}
                    onChange={(e) =>
                      setArticleDraft({
                        ...articleDraft,
                        content: { ...articleDraft.content, [editLang]: e.target.value }
                      })
                    }
                    placeholder={
                      editLang === 'fr'
                        ? 'Écris la version française en Markdown...'
                        : 'Write the English version in Markdown...'
                    }
                    className="w-full px-3 py-2 text-sm font-mono rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold rounded-md bg-peach text-crust hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="size-3.5" aria-hidden="true" />
                    {editingArticleId
                      ? lang === 'fr'
                        ? 'Enregistrer'
                        : 'Save changes'
                      : lang === 'fr'
                        ? 'Ajouter l’article'
                        : 'Add article'}
                  </button>
                  {editingArticleId && (
                    <button
                      type="button"
                      onClick={startNewArticle}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-surface0 text-text hover:bg-surface1 cursor-pointer"
                    >
                      {lang === 'fr' ? 'Annuler' : 'Cancel'}
                    </button>
                  )}
                </div>

                <span className="text-[11px] font-mono text-overlay2">
                  FR: {articleDraft.title.fr ? '✓' : '—'} · EN: {articleDraft.title.en ? '✓' : '—'}
                </span>
              </div>
            </form>
          </section>

          <section className="panel-card has-tab">
            <span className="panel-tab" aria-hidden="true">
              {lang === 'fr' ? 'articles en base' : 'stored articles'}
            </span>

            {state.articles.length === 0 ? (
              <p className="text-xs font-mono text-subtext0">Aucun article enregistré.</p>
            ) : (
              <ul className="divide-y divide-surface0">
                {state.articles.map((art) => (
                  <li
                    key={art.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-text truncate">
                          {art.title[lang] || art.title.fr || art.title.en}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface0 text-subtext0">
                          {art.content.fr ? 'FR' : ''}
                          {art.content.fr && art.content.en ? '+' : ''}
                          {art.content.en ? 'EN' : ''}
                        </span>
                        {!art.published && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-yellow/20 text-yellow border border-yellow/40">
                            {lang === 'fr' ? 'brouillon' : 'draft'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono text-subtext0 mt-0.5">
                        {art.date}{' '}
                        {art.tags.length > 0 ? `· ${art.tags.map((t) => `#${t}`).join(' ')}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void updateArticle(art.id, { published: !art.published })}
                        aria-label={art.published ? 'Hide' : 'Publish'}
                        className="p-1.5 rounded bg-surface0/60 hover:bg-surface1 text-subtext1 cursor-pointer"
                      >
                        {art.published ? (
                          <Eye className="size-3.5 text-green" />
                        ) : (
                          <EyeOff className="size-3.5 text-yellow" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditArticle(art)}
                        aria-label={`Edit ${art.title.fr || art.title.en}`}
                        className="p-1.5 rounded bg-surface0/60 hover:bg-surface1 text-blue cursor-pointer"
                      >
                        <Edit3 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askConfirm(
                            lang === 'fr' ? 'Supprimer cet article ?' : 'Delete this article?',
                            `« ${art.title[lang] || art.title.fr || art.title.en} »`,
                            async () => {
                              const res = await deleteArticle(art.id);
                              if (editingArticleId === art.id) startNewArticle();
                              notify(res.ok ? 'Article supprimé.' : res.error || 'Erreur.');
                            }
                          )
                        }
                        aria-label={`Delete ${art.title.fr || art.title.en}`}
                        className="p-1.5 rounded bg-red/15 hover:bg-red hover:text-crust text-red cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: HOME & PROFILE EDITOR */}
      {activeTab === 'home' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingProfile}
              onClick={() => void handlePersistProfile()}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-peach text-crust hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="size-3.5" aria-hidden="true" />
              {savingProfile
                ? lang === 'fr'
                  ? 'Sauvegarde...'
                  : 'Saving...'
                : lang === 'fr'
                  ? 'Sauvegarder la page Home en base'
                  : 'Save Home page to DB'}
            </button>
          </div>

          <section className="panel-card has-tab space-y-3">
            <span className="panel-tab" aria-hidden="true">
              identité & statut ({editLang.toUpperCase()})
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-subtext0 mb-1">Nom affiché</label>
                <input
                  type="text"
                  value={state.profile.name}
                  onChange={(e) => updateProfile((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-1.5 text-sm rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-subtext0 mb-1">Handle</label>
                <input
                  type="text"
                  value={state.profile.handle}
                  onChange={(e) => updateProfile((p) => ({ ...p, handle: e.target.value }))}
                  className="w-full px-3 py-1.5 text-sm font-mono rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-subtext0 mb-1">
                  Sous-titre ({editLang.toUpperCase()})
                </label>
                <input
                  type="text"
                  value={state.profile.tagline[editLang]}
                  onChange={(e) =>
                    updateProfile((p) => ({
                      ...p,
                      tagline: { ...p.tagline, [editLang]: e.target.value }
                    }))
                  }
                  className="w-full px-3 py-1.5 text-sm rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-subtext0 mb-1">
                  Message de statut ({editLang.toUpperCase()})
                </label>
                <input
                  type="text"
                  value={state.profile.statusMessage[editLang]}
                  onChange={(e) =>
                    updateProfile((p) => ({
                      ...p,
                      statusMessage: { ...p.statusMessage, [editLang]: e.target.value }
                    }))
                  }
                  className="w-full px-3 py-1.5 text-sm rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-mono text-text cursor-pointer">
              <input
                type="checkbox"
                checked={state.profile.online}
                onChange={(e) => updateProfile((p) => ({ ...p, online: e.target.checked }))}
                className="accent-green size-4"
              />
              {lang === 'fr' ? 'Statut disponible (pastille verte)' : 'Available status (green dot)'}
            </label>

            <div>
              <label className="block text-xs font-mono text-subtext0 mb-1">
                Paragraphes « about » ({editLang.toUpperCase()})
              </label>
              <textarea
                rows={5}
                value={state.profile.aboutParagraphs[editLang].join('\n\n')}
                onChange={(e) =>
                  updateProfile((p) => ({
                    ...p,
                    aboutParagraphs: {
                      ...p.aboutParagraphs,
                      [editLang]: e.target.value
                        .split(/\n{2,}/)
                        .map((s) => s.trim())
                        .filter(Boolean)
                    }
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-md bg-mantle border border-surface0 text-text focus:outline-none focus:border-peach"
              />
            </div>
          </section>

          <section className="panel-card has-tab space-y-3">
            <span className="panel-tab" aria-hidden="true">
              outils & projets ({editLang.toUpperCase()})
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-subtext0 mb-1">Langages</label>
                <input
                  type="text"
                  value={state.profile.languages.join(', ')}
                  onChange={(e) =>
                    updateProfile((p) => ({
                      ...p,
                      languages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                    }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono rounded-md bg-mantle border border-surface0 text-text"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-subtext0 mb-1">Frameworks & Outils</label>
                <input
                  type="text"
                  value={state.profile.frameworks.join(', ')}
                  onChange={(e) =>
                    updateProfile((p) => ({
                      ...p,
                      frameworks: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                    }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono rounded-md bg-mantle border border-surface0 text-text"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="text-xs text-subtext0">Projets GitHub</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void handleSyncGithub()}
                  className="text-xs font-semibold px-3 py-1.5 rounded-md bg-blue/20 border border-blue/50 text-blue hover:bg-blue hover:text-crust inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`size-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  Sync GitHub
                </button>
                <button
                  type="button"
                  onClick={addNewProject}
                  className="text-xs font-semibold px-3 py-1.5 rounded-md bg-peach text-crust inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Ajouter
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {state.profile.projects.map((proj) => (
                <div key={proj.id} className="p-3 rounded-md bg-mantle border border-surface0 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={proj.name}
                      onChange={(e) =>
                        updateProfile((p) => ({
                          ...p,
                          projects: p.projects.map((x) =>
                            x.id === proj.id ? { ...x, name: e.target.value } : x
                          )
                        }))
                      }
                      className="px-2.5 py-1 text-xs font-semibold rounded bg-base-darker border border-surface0 text-text"
                    />
                    <input
                      type="text"
                      value={proj.language}
                      onChange={(e) =>
                        updateProfile((p) => ({
                          ...p,
                          projects: p.projects.map((x) =>
                            x.id === proj.id ? { ...x, language: e.target.value } : x
                          )
                        }))
                      }
                      className="px-2.5 py-1 text-xs font-mono rounded bg-base-darker border border-surface0 text-text"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={proj.topics.join(', ')}
                        onChange={(e) =>
                          updateProfile((p) => ({
                            ...p,
                            projects: p.projects.map((x) =>
                              x.id === proj.id
                                ? {
                                    ...x,
                                    topics: e.target.value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
                                  }
                                : x
                            )
                          }))
                        }
                        className="w-full px-2.5 py-1 text-xs font-mono rounded bg-base-darker border border-surface0 text-text"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateProfile((p) => ({
                            ...p,
                            projects: p.projects.filter((x) => x.id !== proj.id)
                          }))
                        }
                        className="p-1.5 rounded bg-red/15 text-red hover:bg-red hover:text-crust cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={proj.description[editLang]}
                    onChange={(e) =>
                      updateProfile((p) => ({
                        ...p,
                        projects: p.projects.map((x) =>
                          x.id === proj.id
                            ? { ...x, description: { ...x.description, [editLang]: e.target.value } }
                            : x
                        )
                      }))
                    }
                    className="w-full px-2.5 py-1 text-xs rounded bg-base-darker border border-surface0 text-subtext1"
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="panel-card has-tab space-y-3">
            <span className="panel-tab" aria-hidden="true">
              parcours ({editLang.toUpperCase()})
            </span>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addNewExperience}
                className="text-xs font-semibold px-3 py-1.5 rounded-md bg-peach text-crust inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="size-3.5" />
                Ajouter
              </button>
            </div>
            <div className="space-y-2.5">
              {state.profile.experiences.map((exp) => (
                <div key={exp.id} className="p-3 rounded-md bg-mantle border border-surface0 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={exp.role[editLang]}
                      onChange={(e) =>
                        updateProfile((p) => ({
                          ...p,
                          experiences: p.experiences.map((x) =>
                            x.id === exp.id ? { ...x, role: { ...x.role, [editLang]: e.target.value } } : x
                          )
                        }))
                      }
                      className="sm:col-span-2 px-2.5 py-1 text-xs font-semibold rounded bg-base-darker border border-surface0 text-text"
                    />
                    <input
                      type="text"
                      value={exp.period[editLang]}
                      onChange={(e) =>
                        updateProfile((p) => ({
                          ...p,
                          experiences: p.experiences.map((x) =>
                            x.id === exp.id ? { ...x, period: { ...x.period, [editLang]: e.target.value } } : x
                          )
                        }))
                      }
                      className="px-2.5 py-1 text-xs font-mono rounded bg-base-darker border border-surface0 text-text"
                    />
                    <div className="flex gap-1.5">
                      <select
                        value={exp.type}
                        onChange={(e) =>
                          updateProfile((p) => ({
                            ...p,
                            experiences: p.experiences.map((x) =>
                              x.id === exp.id ? { ...x, type: e.target.value as 'work' | 'education' } : x
                            )
                          }))
                        }
                        className="w-full px-2 py-1 text-xs rounded bg-base-darker border border-surface0 text-text"
                      >
                        <option value="work">Work</option>
                        <option value="education">Education</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateProfile((p) => ({
                            ...p,
                            experiences: p.experiences.filter((x) => x.id !== exp.id)
                          }))
                        }
                        className="p-1.5 rounded bg-red/15 text-red hover:bg-red hover:text-crust cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={exp.organization}
                    onChange={(e) =>
                      updateProfile((p) => ({
                        ...p,
                        experiences: p.experiences.map((x) =>
                          x.id === exp.id ? { ...x, organization: e.target.value } : x
                        )
                      }))
                    }
                    className="w-full px-2.5 py-1 text-xs rounded bg-base-darker border border-surface0 text-subtext1"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: CV PDF MANAGER */}
      {activeTab === 'cv' && (
        <section className="panel-card has-tab space-y-4">
          <span className="panel-tab" aria-hidden="true">
            cv pdf ({editLang.toUpperCase()}) · /api/cv?lang={editLang}
          </span>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-text">
                {lang === 'fr'
                  ? `Gestion du CV PDF (${editLang.toUpperCase()})`
                  : `Resume PDF Management (${editLang.toUpperCase()})`}
              </h2>
              <p className="text-xs text-subtext0 mt-0.5">
                {lang === 'fr'
                  ? `Utilise le sélecteur FR / EN ci-dessus pour gérer séparément les deux versions (cv.pdf et cv-en.pdf).`
                  : `Use the FR / EN switcher above to manage both versions separately (cv.pdf and cv-en.pdf).`}
              </p>
            </div>

            <div className="flex gap-2">
              <a
                href={`/api/cv?lang=${editLang}&v=${cvVersion}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold px-3 py-1.5 rounded-md bg-surface0 border border-surface1 text-text hover:border-peach inline-flex items-center gap-1.5"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                {lang === 'fr' ? `Ouvrir PDF (${editLang.toUpperCase()})` : `Open PDF (${editLang.toUpperCase()})`}
              </a>
              <button
                type="button"
                disabled={uploadingCv}
                onClick={() => cvInputRef.current?.click()}
                className="text-xs font-semibold px-3 py-1.5 rounded-md bg-peach text-crust hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileUp className="size-3.5" aria-hidden="true" />
                {uploadingCv
                  ? 'Upload...'
                  : lang === 'fr'
                    ? `Remplacer CV ${editLang.toUpperCase()}`
                    : `Upload ${editLang.toUpperCase()} PDF`}
              </button>
              <input
                ref={cvInputRef}
                type="file"
                accept="application/pdf"
                onChange={(e) => void handleCvUpload(e)}
                className="hidden"
              />
            </div>
          </div>

          <iframe
            key={`${editLang}-${cvVersion}`}
            src={`/api/cv?lang=${editLang}&v=${cvVersion}`}
            title={`Aperçu du CV PDF (${editLang.toUpperCase()})`}
            className="w-full h-[640px] rounded-md border border-surface0 bg-white"
          />
        </section>
      )}

      {/* Native HTML5 confirmation modal dialog */}
      <dialog
        ref={dialogRef}
        className="m-auto p-0 rounded-lg bg-base-darker border border-surface1 text-text shadow-xl max-w-md w-[calc(100%-2rem)]"
      >
        {pendingAction && (
          <div className="p-5 space-y-4">
            <h2 className="text-base font-bold text-text">{pendingAction.title}</h2>
            <p className="text-sm text-subtext1">{pendingAction.message}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-surface0 text-text hover:bg-surface1 cursor-pointer"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await pendingAction.onConfirm();
                  dialogRef.current?.close();
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-red text-crust hover:opacity-90 cursor-pointer"
              >
                {lang === 'fr' ? 'Confirmer' : 'Confirm'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
