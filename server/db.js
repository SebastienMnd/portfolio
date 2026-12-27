import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { hashPassword } from './auth.js';
import { DEFAULT_SEED } from './defaultSeed.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FALLBACK_FILE = path.join(__dirname, 'data', 'fallback-store.json');

let pool = null;
let storageMode = 'postgresql';

function ensureFallbackStore() {
  fs.mkdirSync(path.dirname(FALLBACK_FILE), { recursive: true });
  if (!fs.existsSync(FALLBACK_FILE)) {
    const initialPasswordHash =
      process.env.ADMIN_PASSWORD_HASH || hashPassword(process.env.ADMIN_PASSWORD || 'admin123');
    const store = {
      profile: DEFAULT_SEED.profile,
      articles: DEFAULT_SEED.articles,
      admin: {
        username: process.env.ADMIN_USERNAME || 'admin',
        passwordHash: initialPasswordHash
      }
    };
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(store, null, 2), 'utf8');
  }
}

function readFallback() {
  ensureFallbackStore();
  return JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'));
}

function writeFallback(data) {
  fs.mkdirSync(path.dirname(FALLBACK_FILE), { recursive: true });
  fs.writeFileSync(FALLBACK_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export function getStorageMode() {
  return storageMode;
}

export async function initDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    storageMode = 'local-fallback';
    ensureFallbackStore();
    console.warn('[DB] DATABASE_URL absent — démarrage en mode local-fallback (server/data/fallback-store.json).');
    return;
  }

  try {
    pool = new Pool({
      connectionString,
      connectionTimeoutMillis: 4000
    });
    await pool.query('SELECT 1');

    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(schemaSql);

    // Seed profile if empty
    const profRes = await pool.query('SELECT id FROM portfolio_profile WHERE id = 1');
    if (profRes.rowCount === 0) {
      await pool.query('INSERT INTO portfolio_profile (id, data) VALUES (1, $1)', [
        JSON.stringify(DEFAULT_SEED.profile)
      ]);
    }

    // Seed articles if empty
    const artRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM articles');
    if (artRes.rows[0].cnt === 0) {
      for (const art of DEFAULT_SEED.articles) {
        await pool.query(
          `INSERT INTO articles (id, slug, title_fr, title_en, content_fr, content_en, date, tags, published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            art.id,
            art.slug,
            art.title.fr,
            art.title.en,
            art.content.fr,
            art.content.en,
            art.date,
            art.tags,
            art.published
          ]
        );
      }
    }

    // Seed admin user if empty
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const userRes = await pool.query('SELECT id FROM admin_users WHERE username = $1', [adminUsername]);
    if (userRes.rowCount === 0) {
      const passwordHash =
        process.env.ADMIN_PASSWORD_HASH || hashPassword(process.env.ADMIN_PASSWORD || 'admin123');
      await pool.query('INSERT INTO admin_users (username, password_hash) VALUES ($1, $2)', [
        adminUsername,
        passwordHash
      ]);
    }

    storageMode = 'postgresql';
    console.log('[DB] Connecté à PostgreSQL avec succès.');
  } catch (err) {
    console.warn(`[DB] Connexion PostgreSQL impossible (${err.message}). Bascule sur local-fallback.`);
    if (pool) {
      await pool.end().catch(() => {});
      pool = null;
    }
    storageMode = 'local-fallback';
    ensureFallbackStore();
  }
}

function mapArticleRow(row) {
  const isoDate =
    row.date instanceof Date
      ? row.date.toISOString().slice(0, 10)
      : String(row.date).slice(0, 10);
  return {
    id: row.id,
    slug: row.slug,
    title: { fr: row.title_fr, en: row.title_en },
    content: { fr: row.content_fr, en: row.content_en },
    date: isoDate,
    tags: Array.isArray(row.tags) ? row.tags : [],
    published: Boolean(row.published)
  };
}

export async function getAdminUserByUsername(username) {
  if (storageMode === 'postgresql' && pool) {
    const res = await pool.query(
      'SELECT username, password_hash FROM admin_users WHERE username = $1',
      [username]
    );
    return res.rows[0] || null;
  }
  const store = readFallback();
  if (store.admin && store.admin.username === username) {
    return { username: store.admin.username, password_hash: store.admin.passwordHash };
  }
  return null;
}

export async function getPortfolioData(includeDrafts = false) {
  if (storageMode === 'postgresql' && pool) {
    const profRes = await pool.query('SELECT data FROM portfolio_profile WHERE id = 1');
    const artQuery = includeDrafts
      ? 'SELECT * FROM articles ORDER BY date DESC, created_at DESC'
      : 'SELECT * FROM articles WHERE published = TRUE ORDER BY date DESC, created_at DESC';
    const artRes = await pool.query(artQuery);
    return {
      profile: profRes.rows[0]?.data || DEFAULT_SEED.profile,
      articles: artRes.rows.map(mapArticleRow)
    };
  }
  const store = readFallback();
  return {
    profile: store.profile,
    articles: includeDrafts ? store.articles : store.articles.filter((a) => a.published)
  };
}

export async function saveProfile(profile) {
  if (storageMode === 'postgresql' && pool) {
    await pool.query(
      `INSERT INTO portfolio_profile (id, data, updated_at)
       VALUES (1, $1, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [JSON.stringify(profile)]
    );
    return profile;
  }
  const store = readFallback();
  store.profile = profile;
  writeFallback(store);
  return profile;
}

export async function createArticle(article) {
  const id = article.id || `art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const record = {
    id,
    slug: article.slug || id,
    title: { fr: article.title?.fr || '', en: article.title?.en || '' },
    content: { fr: article.content?.fr || '', en: article.content?.en || '' },
    date: article.date || new Date().toISOString().slice(0, 10),
    tags: Array.isArray(article.tags) ? article.tags : [],
    published: article.published !== false
  };

  if (storageMode === 'postgresql' && pool) {
    const res = await pool.query(
      `INSERT INTO articles (id, slug, title_fr, title_en, content_fr, content_en, date, tags, published)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        record.id,
        record.slug,
        record.title.fr,
        record.title.en,
        record.content.fr,
        record.content.en,
        record.date,
        record.tags,
        record.published
      ]
    );
    return mapArticleRow(res.rows[0]);
  }
  const store = readFallback();
  store.articles = [record, ...store.articles];
  writeFallback(store);
  return record;
}

export async function updateArticleById(id, patch) {
  if (storageMode === 'postgresql' && pool) {
    const existingRes = await pool.query('SELECT * FROM articles WHERE id = $1', [id]);
    if (existingRes.rowCount === 0) return null;
    const cur = mapArticleRow(existingRes.rows[0]);
    const next = {
      ...cur,
      ...patch,
      title: patch.title ? { ...cur.title, ...patch.title } : cur.title,
      content: patch.content ? { ...cur.content, ...patch.content } : cur.content
    };
    const res = await pool.query(
      `UPDATE articles
       SET slug = $2, title_fr = $3, title_en = $4, content_fr = $5, content_en = $6,
           date = $7, tags = $8, published = $9, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        next.slug,
        next.title.fr,
        next.title.en,
        next.content.fr,
        next.content.en,
        next.date,
        next.tags,
        next.published
      ]
    );
    return mapArticleRow(res.rows[0]);
  }
  const store = readFallback();
  let updated = null;
  store.articles = store.articles.map((a) => {
    if (a.id !== id) return a;
    updated = {
      ...a,
      ...patch,
      title: patch.title ? { ...a.title, ...patch.title } : a.title,
      content: patch.content ? { ...a.content, ...patch.content } : a.content
    };
    return updated;
  });
  if (updated) writeFallback(store);
  return updated;
}

export async function deleteArticleById(id) {
  if (storageMode === 'postgresql' && pool) {
    const res = await pool.query('DELETE FROM articles WHERE id = $1', [id]);
    return res.rowCount > 0;
  }
  const store = readFallback();
  const before = store.articles.length;
  store.articles = store.articles.filter((a) => a.id !== id);
  if (store.articles.length !== before) {
    writeFallback(store);
    return true;
  }
  return false;
}

export async function resetAllToSeed() {
  if (storageMode === 'postgresql' && pool) {
    await pool.query('UPDATE portfolio_profile SET data = $1, updated_at = NOW() WHERE id = 1', [
      JSON.stringify(DEFAULT_SEED.profile)
    ]);
    await pool.query('DELETE FROM articles');
    for (const art of DEFAULT_SEED.articles) {
      await createArticle(art);
    }
    return DEFAULT_SEED;
  }
  const store = readFallback();
  store.profile = DEFAULT_SEED.profile;
  store.articles = DEFAULT_SEED.articles;
  writeFallback(store);
  return DEFAULT_SEED;
}
