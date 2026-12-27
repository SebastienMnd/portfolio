import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import {
  clearSessionCookie,
  createSessionToken,
  getAuthenticatedUser,
  requireAuth,
  setSessionCookie,
  verifyPassword
} from './auth.js';
import {
  createArticle,
  deleteArticleById,
  getAdminUserByUsername,
  getPortfolioData,
  getStorageMode,
  initDatabase,
  resetAllToSeed,
  saveProfile,
  updateArticleById
} from './db.js';
import { fetchLiveGithubRepos, mergeGithubIntoProfile } from './github.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const CV_PATH_FR = path.join(UPLOADS_DIR, 'cv.pdf');
const CV_PATH_EN = path.join(UPLOADS_DIR, 'cv-en.pdf');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PORT = Number(process.env.PORT || 3001);

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Simple in-memory rate-limit on login endpoint (max 10 attempts / 15 min per IP)
const loginAttempts = new Map();
function loginRateLimit(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = loginAttempts.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  loginAttempts.set(ip, entry);
  if (entry.count > 10) {
    return res.status(429).json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.' });
  }
  next();
}

// Multer memory upload for CV PDF (validated by %PDF- magic bytes)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// --- PUBLIC API ---
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    storage: getStorageMode(),
    cvAvailable: fs.existsSync(CV_PATH_FR),
    cvEnAvailable: fs.existsSync(CV_PATH_EN)
  });
});

app.get('/api/portfolio', async (req, res) => {
  try {
    const isAdmin = Boolean(getAuthenticatedUser(req));
    const data = await getPortfolioData(isAdmin);
    const githubUsername = data.profile?.socials?.githubUsername || 'SebastienMnd';
    const githubResult = await fetchLiveGithubRepos(githubUsername, false);
    const enrichedProfile = mergeGithubIntoProfile(data.profile, githubResult);

    res.json({
      profile: enrichedProfile,
      articles: data.articles,
      meta: {
        storage: getStorageMode(),
        cvAvailable: fs.existsSync(CV_PATH_FR),
        cvEnAvailable: fs.existsSync(CV_PATH_EN),
        githubSource: githubResult.source,
        githubSyncedAt: githubResult.fetchedAt
      }
    });
  } catch (err) {
    console.error('[API] GET /api/portfolio failed:', err);
    res.status(500).json({ error: 'Erreur serveur lors de la lecture du portfolio.' });
  }
});

app.get('/api/github', async (_req, res) => {
  try {
    const data = await getPortfolioData(false);
    const githubUsername = data.profile?.socials?.githubUsername || 'SebastienMnd';
    const githubResult = await fetchLiveGithubRepos(githubUsername, false);
    res.json(githubResult);
  } catch (err) {
    res.status(500).json({ error: 'Impossible de contacter GitHub.' });
  }
});

app.get('/api/cv', (req, res) => {
  const isEn = String(req.query.lang || 'fr').toLowerCase() === 'en';
  const targetPath = isEn && fs.existsSync(CV_PATH_EN) ? CV_PATH_EN : CV_PATH_FR;
  if (!fs.existsSync(targetPath)) {
    return res.status(404).json({ error: 'CV PDF introuvable sur le serveur.' });
  }
  const filename = isEn ? 'Resume_Sebastien_Mande_EN.pdf' : 'CV_Sebastien_Mande_FR.pdf';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
  fs.createReadStream(targetPath).pipe(res);
});

// --- AUTH API ---
app.get('/api/auth/me', (req, res) => {
  const username = getAuthenticatedUser(req);
  res.json({
    authenticated: Boolean(username),
    username: username || null,
    storage: getStorageMode()
  });
});

app.post('/api/auth/login', loginRateLimit, async (req, res) => {
  try {
    const username = String(req.body?.username || 'admin').trim();
    const password = String(req.body?.password || '');
    if (!password) {
      return res.status(400).json({ error: 'Mot de passe requis.' });
    }

    const user = await getAdminUserByUsername(username);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }

    const token = createSessionToken(user.username);
    setSessionCookie(res, token);
    return res.json({ authenticated: true, username: user.username });
  } catch (err) {
    console.error('[API] POST /api/auth/login failed:', err);
    return res.status(500).json({ error: 'Erreur lors de la connexion.' });
  }
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// --- PROTECTED ADMIN API ---
app.put('/api/admin/profile', requireAuth, async (req, res) => {
  try {
    const profile = req.body?.profile;
    if (!profile || typeof profile !== 'object') {
      return res.status(400).json({ error: 'Objet profile requis.' });
    }
    const saved = await saveProfile(profile);
    res.json({ profile: saved });
  } catch (err) {
    console.error('[API] PUT /api/admin/profile failed:', err);
    res.status(500).json({ error: 'Impossible de sauvegarder le profil.' });
  }
});

app.post('/api/admin/articles', requireAuth, async (req, res) => {
  try {
    const created = await createArticle(req.body || {});
    res.status(201).json({ article: created });
  } catch (err) {
    console.error('[API] POST /api/admin/articles failed:', err);
    res.status(500).json({ error: "Impossible de créer l'article." });
  }
});

app.put('/api/admin/articles/:id', requireAuth, async (req, res) => {
  try {
    const updated = await updateArticleById(req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ error: 'Article introuvable.' });
    }
    res.json({ article: updated });
  } catch (err) {
    console.error('[API] PUT /api/admin/articles/:id failed:', err);
    res.status(500).json({ error: "Impossible de modifier l'article." });
  }
});

app.delete('/api/admin/articles/:id', requireAuth, async (req, res) => {
  try {
    const deleted = await deleteArticleById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Article introuvable.' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[API] DELETE /api/admin/articles/:id failed:', err);
    res.status(500).json({ error: "Impossible de supprimer l'article." });
  }
});

app.post('/api/admin/cv', requireAuth, upload.single('cv'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Aucun fichier PDF fourni.' });
  }
  const header = req.file.buffer.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    return res.status(400).json({ error: 'Le fichier envoyé doit être un véritable document PDF.' });
  }
  const isEn = String(req.query.lang || 'fr').toLowerCase() === 'en';
  const targetPath = isEn ? CV_PATH_EN : CV_PATH_FR;
  fs.writeFileSync(targetPath, req.file.buffer);
  res.json({ ok: true, lang: isEn ? 'en' : 'fr', size: req.file.size });
});

app.post('/api/admin/github-refresh', requireAuth, async (_req, res) => {
  try {
    const data = await getPortfolioData(true);
    const githubUsername = data.profile?.socials?.githubUsername || 'SebastienMnd';
    const githubResult = await fetchLiveGithubRepos(githubUsername, true);
    if (!githubResult.repos) {
      return res.status(502).json({ error: "Impossible de joindre l'API GitHub." });
    }
    const enrichedProfile = mergeGithubIntoProfile(data.profile, githubResult);
    await saveProfile(enrichedProfile);
    res.json({
      synced: githubResult.repos.length,
      source: githubResult.source,
      fetchedAt: githubResult.fetchedAt,
      profile: enrichedProfile
    });
  } catch (err) {
    console.error('[API] POST /api/admin/github-refresh failed:', err);
    res.status(500).json({ error: 'Erreur lors de la synchronisation GitHub.' });
  }
});

app.post('/api/admin/reset', requireAuth, async (_req, res) => {
  try {
    const data = await resetAllToSeed();
    res.json(data);
  } catch (err) {
    console.error('[API] POST /api/admin/reset failed:', err);
    res.status(500).json({ error: 'Impossible de réinitialiser les données.' });
  }
});

// --- PRODUCTION STATIC FRONTEND ---
if (fs.existsSync(DIST_DIR)) {
  app.use(
    '/assets',
    express.static(path.join(DIST_DIR, 'assets'), {
      maxAge: '1y',
      immutable: true
    })
  );
  app.use(express.static(DIST_DIR));

  // SPA routing for known client routes; real HTTP 404 for unknown routes
  const KNOWN_ROUTES = new Set(['/', '/thoughts', '/admin']);
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    const cleanPath = req.path.replace(/\/+$/, '') || '/';
    if (!KNOWN_ROUTES.has(cleanPath)) {
      res.status(404);
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

await initDatabase();
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[SERVER] Portfolio API listening on http://localhost:${PORT} (storage: ${getStorageMode()})`);
});
