# Portfolio — Sébastien Mandé (`portfolio.sebastienmnd.dev`)

Portfolio bilingue **FR / EN** (thème sobre *Nuit Étoilée* + mode clair *Aube Bleutée*) développé en **React + Vite + Tailwind CSS v4** avec un back-end **Node.js / Express + PostgreSQL**, une authentification admin par mot de passe hashé (`scrypt` + cookie `HttpOnly` signé HMAC), et le stockage du CV PDF sur le serveur (`/api/cv`).

---

## Développement local (Windows / Linux)

1. Installer les dépendances :
   ```bash
   npm install
   ```
2. Lancer le back-end API (port `3001`) :
   ```bash
   npm run server
   ```
   *(Sans `DATABASE_URL` configuré en local, le serveur bascule automatiquement sur un stockage de dev `server/data/fallback-store.json` avec l'identifiant par défaut `admin` / `admin123`.)*
3. Dans un second terminal, lancer le front-end Vite (port `5173`, proxifié vers `/api`) :
   ```bash
   npm run dev
   ```

---

## Déploiement sur LXC Proxmox (Production + PostgreSQL)

### 1. Préparer PostgreSQL
```sql
CREATE USER portfolio_user WITH PASSWORD 'MOT_DE_PASSE_BDD_FORT';
CREATE DATABASE portfolio_db OWNER portfolio_user;
```
*(Les tables `portfolio_profile`, `articles` et `admin_users` sont créées et initialisées automatiquement au premier démarrage du serveur via `server/schema.sql`.)*

### 2. Générer le hash du mot de passe Admin
```bash
cd /opt/portfolio
npm install --omit=dev
npm run hash-password -- "TonMotDePasseAdminTresFort"
```

### 3. Configurer `.env`
Copier `.env.example` vers `.env` et renseigner :
- `DATABASE_URL=postgresql://portfolio_user:MOT_DE_PASSE_BDD_FORT@127.0.0.1:5432/portfolio_db`
- `ADMIN_USERNAME=admin`
- `ADMIN_PASSWORD_HASH=scrypt:...` *(généré à l'étape 2)*
- `SESSION_SECRET=$(openssl rand -hex 32)`

### 4. Builder le front-end et activer le service systemd
```bash
npm run build
cp deploy/portfolio.service /etc/systemd/system/portfolio.service
systemctl daemon-reload
systemctl enable --now portfolio
```

Le serveur Express sert à la fois l'API (`/api/*`), le CV PDF (`/api/cv`) et le build statique Vite (`dist/`) sur le port `3001`, prêt à être exposé derrière Caddy, Nginx ou un Cloudflare Tunnel sur `https://portfolio.sebastienmnd.dev`.
