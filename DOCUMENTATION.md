# Meme Maker — Project Documentation

Complete reference for the Meme Maker application: product overview, modules, architecture, API, database, configuration, local development, and Contabo + aaPanel deployment.

**Production domain (example):** `https://meme-lord.digitaura.net`  
**Repo layout:** frontend and backend live in the **same folder** (`/www/wwwroot/meme-maker`).

---

## Portfolio — Project details

Copy the blocks below into your portfolio project details page.

### Project name

**Meme Maker** (also branded as Meme Lord)

### Tagline / short description

A multilingual meme platform where anyone can browse, download, and share memes — and create new ones with an in-browser generator and sticker maker — while admins manage the full catalog from a dedicated dashboard.

### One-liner (card / listing)

Full-stack meme discovery and creation site with multilingual UI, canvas meme/sticker tools, and an admin CMS — deployed on Contabo with aaPanel.

### Long description (details page)

Meme Maker is a worldwide meme website built as a modern full-stack web application. Visitors can explore a curated library of memes by category and subcategory, search the catalog, like and download files, and share links (including WhatsApp). Beyond browsing, the product includes creative tools that run entirely in the browser: a classic meme caption generator (top/bottom text on popular templates) and a sticker maker for custom sticker-style images.

The public experience requires no account. Content operations are handled through a protected admin area where an editor can manage categories, subcategories, memes (image, GIF, video, or URL), and template records. The interface is available in English, Arabic (with right-to-left layout), Spanish, and French, so the same catalog can serve a global audience.

Technically, the project uses a React + Vite frontend and an Express + TypeScript API backed by MySQL. Uploaded media is stored on the server and served through the API. Frontend and backend ship from a single repository and are deployed together on a Contabo VPS using aaPanel (Nginx reverse proxy, SSL, PM2 process management) with GitHub Actions for automatic deploys on push.

### Role

Full-stack development — product UI, REST API, MySQL data layer, admin CMS, i18n, file uploads, and production deployment (Contabo + aaPanel + CI/CD).

### Key features

- Browse, search, filter, like, download, and share memes
- Category and subcategory navigation
- In-browser meme generator (classic templates + editable captions)
- In-browser sticker maker
- Multilingual UI: English, Arabic (RTL), Spanish, French
- Admin dashboard: overview stats, CRUD for categories, subcategories, memes, and templates
- Media uploads (images, GIFs, videos) or external URLs
- Secure admin login with bearer-token protected write APIs
- Same-origin production setup (static SPA + API + uploads behind Nginx)
- Automated Contabo deployment via GitHub Actions

### Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS, shadcn/ui |
| Backend | Node.js, Express, TypeScript, Multer |
| Database | MySQL |
| Auth | Shared admin credentials + bearer token |
| Hosting | Contabo VPS, aaPanel, Nginx, PM2, Let’s Encrypt SSL |
| CI/CD | GitHub Actions (SSH deploy) |

### Modules (for portfolio “what’s inside”)

| Module | What it does |
| --- | --- |
| Browse / Home | Meme feed, search, filters, like & download |
| Meme Generator | Client-side caption editor on classic templates |
| Sticker Maker | Client-side sticker creation tools |
| Admin CMS | Login, overview analytics, full content CRUD |
| REST API | Auth, categories, memes, templates, uploads |
| i18n | Four languages with RTL support for Arabic |
| Deploy | aaPanel Nginx + PM2 + GitHub auto-deploy |

### Highlights / outcomes

- End-to-end product: discovery, creation tools, and content management in one app
- Production-ready monorepo-style layout (frontend + backend in one folder) with clean Nginx routing
- Global-ready UI with Arabic RTL and bilingual content fields
- Automated delivery pipeline from GitHub to Contabo

### Live demo & links

| Field | Value |
| --- | --- |
| Live URL | `https://meme-lord.digitaura.net` |
| Health check | `https://meme-lord.digitaura.net/api/health` |
| Repository | *(add your GitHub URL)* |

### Suggested portfolio metadata

```text
Title:       Meme Maker
Category:    Full-Stack Web App
Year:        2025–2026
Client:      Personal / Digitaura
Status:      Live
Primary tags: React, TypeScript, Express, MySQL, Vite, aaPanel, Contabo
```

### Short “About this project” blurb (ready to paste)

> Meme Maker is a full-stack meme platform for discovering and creating viral content. Users browse a categorized meme library, generate captions on classic templates, and craft stickers in the browser — all without signing up. An admin CMS powers the catalog with multilingual content (EN / AR / ES / FR), media uploads, and analytics. Built with React, TypeScript, Express, and MySQL, and deployed on Contabo with aaPanel, Nginx, PM2, and GitHub Actions.

---

## 1. Product overview

Meme Maker is a worldwide meme site. Visitors can:

- Browse memes by category / subcategory
- Search, like, download, copy link, and share (including WhatsApp)
- Caption classic templates in the browser (`/generator`)
- Create stickers in the browser (`/stickers`)

Admins can sign in and manage categories, subcategories, memes, and database templates.

| Audience | Needs account? |
| --- | --- |
| Public visitors | No |
| Admin dashboard | Yes (single shared admin login) |

### Languages (i18n)

| Code | Language | Notes |
| --- | --- | --- |
| `en` | English | Default fallback |
| `ar` | Arabic | RTL layout |
| `es` | Spanish | |
| `fr` | French | |

- UI strings: `src/i18n/translations.ts`
- Provider: `src/i18n/I18nProvider.tsx`
- Stored in `localStorage` key `meme_maker_lang`
- First visit uses browser language when it matches one of the four
- URL override: `?lang=ar` (or `en` / `es` / `fr`)
- Content fields use English + Arabic labels (`name` / `nameAr`, `title` / `titleAr`)

---

## 2. Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | Vite, React 18, TypeScript, React Router, TanStack Query, Tailwind CSS, shadcn/ui (Radix) |
| Backend | Node.js, Express, TypeScript, Multer (uploads), dotenv |
| Database | MySQL (`mysql2` pool) |
| Process manager | PM2 (`meme-maker-api`) |
| Web server | Nginx via aaPanel (static `dist/` + reverse proxy to API) |
| Deploy | Contabo VPS, aaPanel, GitHub Actions SSH deploy |

---

## 3. High-level architecture

```text
Browser
  │
  ▼
Nginx (aaPanel)  ──►  /www/wwwroot/meme-maker/dist   (React SPA)
  │
  ├── /api/*      ──►  http://127.0.0.1:3017/api/*   (Express)
  └── /uploads/*  ──►  http://127.0.0.1:3017/uploads/* (static files)
                              │
                              ▼
                         MySQL (meme_maker)
                         backend/uploads/
```

**Same-folder deploy**

```text
/www/wwwroot/meme-maker/          ← git clone (frontend + backend)
├── dist/                         ← Vite production build (Nginx root)
├── src/                          ← frontend source
├── backend/
│   ├── dist/                     ← compiled API (PM2 runs this)
│   ├── uploads/                  ← uploaded meme files
│   └── .env                      ← secrets (not in git)
├── deploy/                       ← server scripts + Nginx examples
└── .github/workflows/deploy.yml  ← auto-deploy on push
```

---

## 4. Pages & routes (frontend)

| URL | Page | Module | Access |
| --- | --- | --- | --- |
| `/` | Browse / home | `src/pages/Index.tsx` | Public |
| `/memes/:categoryId/:subcategoryId?` | Category / subcategory listing | `src/pages/Index.tsx` | Public |
| `/meme/:id` | One meme: view, download, share, related | `src/pages/MemePage.tsx` | Public |
| `/generator` | Classic meme caption editor | `src/pages/MemeGenerator.tsx` | Public |
| `/stickers` | Sticker maker | `src/pages/StickerMaker.tsx` | Public |
| `/admin/*` | Admin login + dashboard | `src/pages/Admin.tsx` | Admin token |
| `*` | 404 | `src/pages/NotFound.tsx` | Public |

Defined in `src/App.tsx`.

### Admin sub-routes

| Path | Purpose | Component |
| --- | --- | --- |
| `/admin` | Overview stats | `OverviewPage.tsx` |
| `/admin/categories` | CRUD categories | `CategoriesPage.tsx` |
| `/admin/subcategories` | CRUD subcategories | `SubcategoriesPage.tsx` |
| `/admin/memes` | CRUD memes + uploads | `MemesPage.tsx` |
| `/admin/templates` | CRUD DB templates | `TemplatesPage.tsx` |
| `/admin/visitors` | Visitor log and stats (section 18) | `VisitorsPage.tsx` |

Layout / shell: `src/components/admin/AdminLayout.tsx`.

---

## 5. Frontend modules

### 5.1 Entry & app shell

| File | Role |
| --- | --- |
| `src/main.tsx` | React DOM mount |
| `src/App.tsx` | Providers (Query, i18n, tooltips, toasts) + routes |
| `index.html` | HTML shell |
| `vite.config.ts` | Vite config (dev port `8080`, `@` alias) |

### 5.2 Pages

| Module | Description |
| --- | --- |
| `pages/Index.tsx` | Home: hero, categories, search, meme grid |
| `pages/MemeGenerator.tsx` | Browser meme editor (built-in templates) |
| `pages/StickerMaker.tsx` | Sticker creation page |
| `pages/Admin.tsx` | Login gate + admin nested routes |
| `pages/NotFound.tsx` | Unknown routes |

### 5.3 Feature components

| Module | Description |
| --- | --- |
| `components/Header.tsx` | Nav, language, links to generator / admin |
| `components/Footer.tsx` | Footer + language |
| `components/Hero.tsx` | Landing hero |
| `components/Logo.tsx` | Brand mark |
| `components/LanguageSwitcher.tsx` | `en` / `ar` / `es` / `fr` |
| `components/CategoryNav.tsx` | Category / subcategory filters |
| `components/MemeGrid.tsx` | Grid of meme cards |
| `components/MemeCard.tsx` | Like, download, share, preview |
| `components/MemeEditor.tsx` | Canvas caption editor (generator) |
| `components/StickerMaker.tsx` | Sticker UI |
| `components/ApiDataViewer.tsx` | Debug / API data helper |

### 5.4 Admin components

| Module | Description |
| --- | --- |
| `admin/AdminLayout.tsx` | Sidebar shell |
| `admin/OverviewPage.tsx` | Counts, top downloads, latest, per-category |
| `admin/CategoriesPage.tsx` | Category CRUD |
| `admin/SubcategoriesPage.tsx` | Subcategory CRUD |
| `admin/MemesPage.tsx` | Meme CRUD + file/URL upload |
| `admin/TemplatesPage.tsx` | Template CRUD |
| `admin/CategoryPicker.tsx` | Category / subcategory select |
| `admin/AdminData.tsx` | Shared admin data loading |
| `admin/shared.tsx` | Shared admin UI helpers |

### 5.5 Libraries & hooks

| Module | Description |
| --- | --- |
| `lib/api.ts` | HTTP client, auth token helpers, `getFileUrl()` |
| `lib/utils.ts` | `cn()` and small utilities |
| `lib/stickerCanvas.ts` | Sticker canvas rendering |
| `lib/stickerClip.ts` | Sticker clipping helpers |
| `hooks/use-toast.ts` | Toast notifications |
| `hooks/use-mobile.tsx` | Mobile breakpoint helper |
| `i18n/I18nProvider.tsx` | Language context |
| `i18n/translations.ts` | All UI strings |

### 5.6 UI kit

`src/components/ui/*` — shadcn/ui primitives (button, dialog, input, table, sidebar, etc.). Used across public and admin UIs.

---

## 6. Backend modules

### 6.1 Server

| Module | Description |
| --- | --- |
| `backend/src/server.ts` | Express app, CORS, static `/uploads`, health, route mount, sample seed on empty DB |
| Default listen | `0.0.0.0:3017` (override with `PORT`) |

### 6.2 Routes

| Module | Mount | Description |
| --- | --- | --- |
| `routes/auth.ts` | `/api/auth` | Login + token verify |
| `routes/categories.ts` | `/api/categories` | Categories + nested subcategories |
| `routes/memes.ts` | `/api/memes` | Memes CRUD, like, download, multipart upload |
| `routes/templates.ts` | `/api/templates` | Template CRUD |
| `routes/activity.ts` | `/api/activity` | Visitor log (section 18) |

Also on the server:

- `GET /api/health` — liveness JSON
- `GET /api/test` — simple public test endpoint
- Static: `/uploads/*` → `backend/uploads/`

### 6.3 Database layer

| Module | Description |
| --- | --- |
| `db/mysql.ts` | dotenv load, pool, `CREATE DATABASE` / tables on startup |
| `db/database.ts` | Query helpers for categories, subcategories, memes, templates |

### 6.4 Middleware

| Module | Description |
| --- | --- |
| `middleware/auth.ts` | Bearer token check vs `ADMIN_TOKEN`; login credential constants |
| `middleware/upload.ts` | Multer disk storage under `backend/uploads`, size/type limits |

### 6.5 Types & seeds

| Module | Description |
| --- | --- |
| `types/index.ts` | Shared TS interfaces / DTOs |
| `seeds/egypt.ts` | Optional Egyptian categories seed (`npm run seed:egypt`) |

---

## 7. Features by module

### Browse (`/`)

- Load categories + memes from API
- Filter by category / subcategory
- Search titles
- Like (public, not per-user identity)
- Download (increments counter)
- Share / copy link / WhatsApp

### Generator (`/generator`)

- Built-in classic templates in the frontend (Drake, Distracted Boyfriend, etc.)
- Top / bottom text, drag text, canvas export
- Does **not** write to the database
- Separate from admin “templates” table

### Stickers (`/stickers`)

- Client-side sticker creation tools (`StickerMaker`, canvas helpers)

### Admin (`/admin`)

- Login with username/password → receives shared `ADMIN_TOKEN`
- Token stored as `localStorage.admin_token`
- Sent as `Authorization: Bearer <token>` on mutating requests
- Overview dashboard + CRUD for categories, subcategories, memes, templates
- Meme create/edit supports file upload or external URL

---

## 8. Authentication model

Not JWT. A single shared secret token.

| Setting | Default (change in production) |
| --- | --- |
| `ADMIN_USERNAME` | `admin` |
| `ADMIN_PASSWORD` | `admin123` |
| `ADMIN_TOKEN` | `admin-secret-token-change-in-production` |

**Flow**

1. `POST /api/auth/login` with `{ username, password }`
2. On success → `{ success: true, token: "<ADMIN_TOKEN>" }`
3. Frontend stores token; sends Bearer header on create/update/delete
4. `GET /api/auth/verify` checks the header

**Protected:** category / subcategory / meme / template write operations  
**Public:** list/read, like, download, login, verify, health

---

## 9. Database schema

Database name default: `meme_maker` (created automatically if missing).

### `categories`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | VARCHAR(255) PK | Stable string id |
| `name` | VARCHAR(255) | Display name |
| `nameAr` | VARCHAR(255) | Arabic name |
| `icon` | VARCHAR(10) | Emoji / short icon |
| `created_at` / `updated_at` | TIMESTAMP | Auto |

### `subcategories`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | VARCHAR(255) PK | |
| `category_id` | VARCHAR(255) FK → categories | `ON DELETE CASCADE` |
| `name` / `nameAr` | VARCHAR(255) | |
| timestamps | TIMESTAMP | |

### `memes`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | VARCHAR(255) PK | |
| `type` | ENUM(`image`,`video`,`sticker`,`gif`) | |
| `title` / `titleAr` | VARCHAR(255) | |
| `url` | VARCHAR(500) | `/uploads/...` or external URL |
| `thumbnail` | VARCHAR(500) | Optional |
| `category_id` | FK → categories | `ON DELETE CASCADE` |
| `subcategory_id` | FK → subcategories | `ON DELETE SET NULL` |
| `likes` / `downloads` | INT | Defaults `0` |
| timestamps | TIMESTAMP | |

### `templates`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | VARCHAR(255) PK | |
| `name` / `nameAr` | VARCHAR(255) | |
| `image_url` | VARCHAR(500) | |
| `category_id` / `subcategory_id` | FKs | Same cascade rules as memes |
| timestamps | TIMESTAMP | |

On first boot with an empty `categories` table, sample categories/subcategories are inserted from `server.ts`.

---

## 10. REST API reference

Base URL (local): `http://localhost:3017/api`  
Base URL (production behind Nginx): `https://meme-lord.digitaura.net/api`

### Auth

| Method | Path | Auth | Body / notes |
| --- | --- | --- | --- |
| POST | `/auth/login` | No | `{ username, password }` → `{ success, token }` |
| GET | `/auth/verify` | Bearer | `{ valid: true }` |

### Categories

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/categories` | No — includes `subcategories` |
| GET | `/categories/:id` | No |
| POST | `/categories` | Yes — `id`, `name`, `nameAr`, `icon` |
| PUT | `/categories/:id` | Yes |
| DELETE | `/categories/:id` | Yes — also removes related subcategories & memes |

### Subcategories

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/categories/:categoryId/subcategories` | No |
| POST | `/categories/:categoryId/subcategories` | Yes — `id`, `name`, `nameAr` |
| PUT | `/categories/subcategories/:id` | Yes |
| DELETE | `/categories/subcategories/:id` | Yes |

### Memes

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/memes` | No | Query: `category`, `subcategory`, `search`, `limit`, `offset` |
| GET | `/memes/:id` | No | |
| POST | `/memes` | Yes | `multipart/form-data`: `file` **or** `url` + metadata |
| PUT | `/memes/:id` | Yes | Can replace file |
| DELETE | `/memes/:id` | Yes | Deletes DB row + local `/uploads` file when applicable |
| POST | `/memes/:id/like` | No | Returns updated meme |
| POST | `/memes/:id/download` | No | Returns updated meme |

Upload MIME types: JPEG, PNG, GIF, WebP, MP4, WebM, QuickTime, AVI. Max size: `MAX_FILE_SIZE` (default 10 MB).

### Templates

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/templates` | No — query `category`, `subcategory` |
| GET | `/templates/:id` | No |
| POST | `/templates` | Yes |
| PUT | `/templates/:id` | Yes |
| DELETE | `/templates/:id` | Yes |

### Other

| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/health` | `{ status, message, timestamp }` |
| GET | `/api/test` | Simple OK payload |

---

## 11. Configuration

### Frontend

Root `.env` / `.env.production`:

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3017/api` (dev) | API base for `lib/api.ts` |
| `VITE_API_URL` | `/api` (production) | Same-origin via Nginx |

`.env.production.example`:

```env
VITE_API_URL=/api
```

File URLs stored as `/uploads/...` resolve through the API origin (`getFileUrl` strips `/api`).

### Backend (`backend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3017` | API listen port |
| `SITE_URL` | request host | Public address for canonical links, sitemap and previews |
| `NODE_ENV` | `production` / `development` | Environment |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` (use aaPanel DB user in prod) | MySQL user |
| `DB_PASSWORD` | empty | MySQL password |
| `DB_NAME` | `meme_maker` | Database name |
| `ADMIN_USERNAME` | `admin` | Admin login |
| `ADMIN_PASSWORD` | `admin123` | Admin password |
| `ADMIN_TOKEN` | see above | Bearer secret |
| `MAX_FILE_SIZE` | `10485760` | Upload limit (bytes) |
| `VISITOR_LOG_DAYS` | `90` | Visitor log entries older than this are deleted |

Copy from `backend/.env.example`. **Never commit** `backend/.env`.

Unused SMTP fields may appear from older templates; this app does not send email.

---

## 12. Local development

Requirements: **Node.js 18+** (20/22 recommended), **npm**, **MySQL**.

```sh
# Terminal 1 — API
cd backend
cp .env.example .env   # edit DB + admin secrets
npm install
npm run dev            # http://localhost:3017

# Terminal 2 — frontend
cd ..
npm install
npm run dev            # http://localhost:8080
```

Optional:

```sh
cd backend
npm run seed:egypt     # Egyptian categories (safe to re-run)
```

Scripts:

| Location | Script | Action |
| --- | --- | --- |
| Root | `npm run dev` | Vite dev server |
| Root | `npm run build` | Production frontend → `dist/` |
| Root | `npm run lint` | ESLint |
| Backend | `npm run dev` | `tsx watch` API |
| Backend | `npm run build` | `tsc` → `backend/dist/` |
| Backend | `npm start` | `node dist/server.js` |
| Backend | `npm run seed:egypt` | Seed script |

---

## 13. Production deploy (Contabo + aaPanel)

### 13.1 aaPanel prerequisites

1. Install: **Nginx**, **MySQL**, **Node.js 20/22**, **PM2 Manager**
2. Create database `meme_maker` (+ user/password)
3. Add website for domain (e.g. `meme-lord.digitaura.net`)
4. SSL via Let’s Encrypt

### 13.2 App path

Default: `/www/wwwroot/meme-maker`  
Nginx **website root** must be: `/www/wwwroot/meme-maker/dist`  
API process: PM2 name `meme-maker-api` on port **3017**

### 13.3 Deploy scripts

| File | Purpose |
| --- | --- |
| `deploy/setup-aapanel.sh` | First-time clone + env + first build |
| `deploy/deploy.sh` | `npm ci/build` frontend + backend, restart PM2, health check |
| `deploy/ecosystem.config.cjs` | PM2 process definition (`PORT=3017`) |
| `deploy/nginx.conf` | Full aaPanel vhost example (same-folder) |
| `deploy/aapanel-nginx-snippet.conf` | Snippet: root=`dist`, `/api` + `/uploads` → `:3017` |

### 13.4 Nginx (same folder)

- `root` → `/www/wwwroot/meme-maker/dist`
- `location /` → built files from `dist/`, everything else proxied to Express, which adds SEO tags (section 17)
- `location ^~ /uploads/` must keep the `^~`, or the image rule catches uploads and returns 404
- `location /api/` → `proxy_pass http://127.0.0.1:3017`
- `/uploads/` → `proxy_pass http://127.0.0.1:3017`
- `client_max_body_size 12M`

### 13.5 GitHub Actions

Workflow: `.github/workflows/deploy.yml`  
Triggers: push to `main` / `master`, or manual `workflow_dispatch`.

| Secret | Required | Description |
| --- | --- | --- |
| `CONTABO_HOST` | Yes | VPS IP / hostname |
| `CONTABO_USER` | Yes | SSH user (often `root`) |
| `CONTABO_SSH_KEY` | Yes | Private key PEM |
| `CONTABO_PORT` | No | SSH port (default 22) |
| `CONTABO_APP_PATH` | No | Default `/www/wwwroot/meme-maker` |
| `CONTABO_NODE_BIN` | No | e.g. `/www/server/nodejs/v22.23.2/bin` |
| `CONTABO_BRANCH` | No | Override deploy branch |

Server must use aaPanel Node **≥ 18** (system `/usr/bin/node` v10 will fail).

Manual deploy on VPS:

```sh
cd /www/wwwroot/meme-maker
git pull
export NODE_BIN_DIR=/www/server/nodejs/v22.23.2/bin   # if needed
bash deploy/deploy.sh
```

Health: `curl http://127.0.0.1:3017/api/health`  
Public: `https://meme-lord.digitaura.net/api/health`

---

## 14. Project directory map

```text
meme-maker/
├── src/                          # Frontend source
│   ├── pages/                    # Route pages
│   ├── components/               # Feature + admin + ui
│   ├── i18n/                     # Translations + provider
│   ├── lib/                      # API client, sticker helpers
│   ├── hooks/
│   ├── App.tsx
│   └── main.tsx
├── backend/
│   ├── src/
│   │   ├── server.ts
│   │   ├── routes/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── types/
│   │   └── seeds/
│   ├── uploads/                  # Runtime uploads (gitignored)
│   ├── dist/                     # Compiled API (gitignored)
│   ├── .env                      # Secrets (gitignored)
│   └── .env.example
├── deploy/                       # Contabo / aaPanel / PM2 / Nginx
├── dist/                         # Frontend production build (gitignored)
├── .github/workflows/deploy.yml
├── .env.production.example
├── DOCUMENTATION.md              # This file
├── PROJECT.md                    # Shorter product overview
└── package.json                  # Frontend package
```

---

## 15. Operational notes

- Sample categories seed **only when** `categories` is empty; later admin/MySQL edits persist.
- Deleting a category cascades to its subcategories and memes.
- Likes are not tied to user accounts; each like request increments the counter.
- Generator / sticker downloads are client-side images; they do not create DB memes. Publish via `/admin`.
- Keep `backend/.env` and `uploads/` on the server across deploys (gitignored; not overwritten by `git reset`).
- Change default admin credentials before exposing the site publicly.

---

## 16. Quick troubleshooting

| Symptom | Check |
| --- | --- |
| Deploy uses Node v10 | aaPanel Node path / `NODE_BIN_DIR` / symlinks to `/usr/local/bin` |
| Frontend loads, API 404 | Nginx `root` must be `…/dist`; `/api` proxy → `:3017` |
| Health check fails | `pm2 status`, `pm2 logs meme-maker-api`, `ss -tlnp \| grep 3017` |
| Uploads fail | `client_max_body_size`, `MAX_FILE_SIZE`, `backend/uploads` writable |
| Admin always logged out | `ADMIN_TOKEN` mismatch; clear `admin_token` and login again |
| Empty site | MySQL credentials in `backend/.env`; hit `/api/categories` |

---

## 17. SEO

Express sends the built `index.html` with tags for the requested page, so search engines and link previews (WhatsApp, Facebook, X) see them without running JavaScript.

| File | Role |
| --- | --- |
| `shared/seo.json` | Titles and descriptions in all four languages. Used by server and frontend. |
| `backend/src/seo/pages.ts` | Decides the tags, links and structured data for each URL. Unknown URLs return 404. |
| `backend/src/seo/html.ts` | Writes the tags into `index.html` |
| `backend/src/seo/sitemap.ts` | `/sitemap.xml`, built from the database |
| `src/lib/seo.ts` | Updates title, description and canonical link while navigating in the browser |
| `public/` | Share image, favicon, app icons, web manifest |

- English uses the plain URL; other languages add `?lang=ar`, `?lang=es` or `?lang=fr`.
- Categories without memes are `noindex` and left out of the sitemap until they have one.
- A new public route needs an entry in both `src/App.tsx` and `backend/src/seo/pages.ts`.
- The Vite dev server does not add these tags. To check them locally: `npm run build` with `VITE_API_URL=/api`, start the backend, and open `http://localhost:3017`.

---

## 18. Visitor log

Shown at `/admin/visitors`. Each action is one row in the `visitor_events` table, created on startup: time, IP, country, region, city, action, page, detail, referring site, language, browser, system and device type.

| File | Role |
| --- | --- |
| `src/lib/activity.ts` | `track(action, detail)` reports an action; also holds the random visitor ID (`localStorage.meme_maker_visitor`) |
| `src/components/PageViews.tsx` | Reports each public page opened |
| `backend/src/activity/store.ts` | Saves, lists, summarises and cleans up entries |
| `backend/src/activity/location.ts` | IP to country and city, using the DB-IP Lite database in `node_modules` |

| Method | Path | Auth |
| --- | --- | --- |
| POST | `/activity` | No (120 per minute per IP are kept) |
| GET | `/activity`, `/activity/visitors` | Yes; query `from`, `action`, `country`, `visitor`, `search`, `limit`, `offset` |
| GET | `/activity/summary` | Yes; query `from`, `tz` |
| DELETE | `/activity/visitors/:id` | Yes |

- To record a new action, add it to `PUBLIC_ACTIONS` in `store.ts`, `VisitorAction` in `src/lib/activity.ts`, and `ACTIONS` in `VisitorsPage.tsx`.
- Locations are estimates. Refresh the data now and then: `npm update @ip-location-db/dbip-city-mmdb` in `backend/`, then commit the lock file. Its licence requires the DB-IP link on the Visitors page.
- Nginx must send `X-Forwarded-For` for `/api/` (it does in `deploy/nginx.conf`); otherwise every visitor shows as `127.0.0.1`.
- Known bots are skipped. Admin pages are not logged, but admin sign-ins and failed attempts are.
- IP addresses are personal data. The home page FAQ tells visitors what is recorded; update it if that changes.

---

*Last updated for Contabo + aaPanel same-folder deploy, API port `3017`, and modules including browse, generator, stickers, and admin.*
