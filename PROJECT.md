# Meme Maker

> Full reference (modules, API, DB, deploy): see **[DOCUMENTATION.md](./DOCUMENTATION.md)**.

A worldwide meme site. Visitors browse memes by category, download or share them, and caption classic templates in the browser. An admin can sign in and manage categories, memes, and templates.

The public site does not require an account. Only the admin dashboard does.

The interface is available in English, Arabic (right-to-left), Spanish, and French. Visitors switch language from the header or footer. The choice is saved in the browser as `localStorage` key `meme_maker_lang`; first-time visitors get their browser language when it is one of these four. Adding `?lang=ar` (or `en`, `es`, `fr`) to any URL also sets it. Interface text lives in `src/i18n/translations.ts`.

## What you can do

| Page | URL | Who can use it |
| --- | --- | --- |
| Browse | `/` | Anyone |
| Category | `/memes/<category>` or `/memes/<category>/<subcategory>` | Anyone |
| One meme | `/meme/<id>` | Anyone |
| Meme generator | `/generator` | Anyone. Runs in the browser. No login. |
| Admin | `/admin` | Admin login required |

**Browse.** Search, filter by category and subcategory, like a meme, download the file, copy the link, or share it (including WhatsApp).

**Generator.** Pick a built-in classic template (Drake, Distracted Boyfriend, and others), edit top and bottom text, drag the text, then download or share the image. These templates are bundled in the page. They are separate from templates stored in the database.

**Admin.** A dashboard with a sidebar: an overview (counts, total likes and downloads, most downloaded and latest memes, memes per category) and one page each for categories, subcategories, memes, and database templates (`/admin/categories`, `/admin/subcategories`, `/admin/memes`, `/admin/templates`). Each page lists the records with search and filters, and lets you add, edit, and delete them. Meme uploads accept an image, GIF, or video file, or a URL; editing a meme can replace its file. IDs and a subcategory's parent category can't be changed after creation.

## Admin login

Open **Upload** in the header, or go to `/admin`.

Default credentials, used when `backend/.env` does not set them:

| Field | Value |
| --- | --- |
| Username | `admin` |
| Password | `admin123` |

After a successful login the API returns a token. The site stores it in the browser as `localStorage` key `admin_token` and sends it as `Authorization: Bearer <token>` on create, update, and delete requests.

There is no separate logout button. Clearing site data for this origin, or removing `admin_token` from local storage, signs you out. Reloading `/admin` calls `GET /api/auth/verify` and shows the login form again if the token is missing or wrong.

Change the defaults before anyone else can reach the server. In `backend/.env`:

```env
ADMIN_USERNAME=your-username
ADMIN_PASSWORD=a-long-password
ADMIN_TOKEN=a-long-random-string
```

Restart the backend after changing these. `ADMIN_TOKEN` is a single shared secret, not a signed JWT. Anyone who has that string can call the protected endpoints. The login response returns this same token.

Protected actions (need the bearer token):

- Create, update, and delete categories
- Create, update, and delete subcategories
- Create, update, and delete memes
- Create, update, and delete templates

Public actions (no token):

- List and read categories, memes, and templates
- Like a meme and count a download
- Log in and verify a token
- Health check

## Run it locally

You need Node.js, npm, and MySQL. The API expects MySQL on `localhost:3306` with user `root` and an empty password unless you change that. It creates the database `meme_maker` and the tables on startup. If there are no categories yet, it inserts sample ones (Classic, Reactions, Stickers, Videos, Sports, Trending).

Install and start the API:

```sh
cd backend
npm install
npm run dev
```

API: `http://localhost:3001`  
Health check: `http://localhost:3001/api/health`  
Uploaded files: `http://localhost:3001/uploads`

In a second terminal, from the project root:

```sh
npm install
npm run dev
```

The site starts at `http://localhost:8080`. If that port is taken, Vite prints the next free port (for example `8081`).

Both processes need to stay running. The site loads memes and categories from the API.

## Configuration

Frontend, optional file in the project root:

```env
VITE_API_URL=http://localhost:3001/api
```

If this is unset, the site uses `http://localhost:3001/api`. File paths stored as `/uploads/...` are loaded from the same host with `/api` removed.

Backend, in `backend/.env`. Every value below has a default, so the file can omit them:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | API port |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` | MySQL user |
| `DB_PASSWORD` | empty | MySQL password |
| `DB_NAME` | `meme_maker` | Database name. Created if missing. |
| `ADMIN_USERNAME` | `admin` | Admin login name |
| `ADMIN_PASSWORD` | `admin123` | Admin login password |
| `ADMIN_TOKEN` | `admin-secret-token-change-in-production` | Bearer token issued at login |
| `MAX_FILE_SIZE` | `10485760` (10 MB) | Max upload size in bytes |

`backend/.env` may also contain unused mail settings left from an older template. This app does not send email.

## API

Base URL: `http://localhost:3001/api`

### Auth

- `POST /auth/login` with JSON `{ "username", "password" }`  
  Success: `{ "success": true, "token": "..." }`  
  Failure: `401`
- `GET /auth/verify` with header `Authorization: Bearer <token>`  
  Success: `{ "valid": true }`

### Categories

- `GET /categories` — all categories, each with `subcategories`
- `GET /categories/:id`
- `POST /categories` — auth. Body: `id`, `name`, `nameAr`, `icon`
- `PUT /categories/:id` — auth
- `DELETE /categories/:id` — auth. Also deletes its subcategories and memes in that category.
- `GET /categories/:categoryId/subcategories`
- `POST /categories/:categoryId/subcategories` — auth. Body: `id`, `name`, `nameAr`
- `PUT /categories/subcategories/:id` — auth
- `DELETE /categories/subcategories/:id` — auth

`name` is the label shown on the site. `nameAr` is the Arabic label, shown instead of `name` when a visitor picks Arabic. The admin form calls it **Arabic name**. Memes work the same way with `title` and `titleAr`.

### Memes

- `GET /memes` — query: `category`, `subcategory`, `search`, `limit`, `offset`
- `GET /memes/:id`
- `POST /memes` — auth. `multipart/form-data`. Send a `file`, or a `url` if there is no file. Also send `title`, `titleAr`, `category_id`, and `type` when you are not uploading a file. Optional: `thumbnail`, `subcategory_id`, `id`.
- `PUT /memes/:id` — auth
- `DELETE /memes/:id` — auth. Deletes the database row and, when the file lives under `/uploads/`, the file on disk.
- `POST /memes/:id/like` — public. Returns the meme with the new like count.
- `POST /memes/:id/download` — public. Returns the meme with the new download count.

Meme `type` is one of `image`, `video`, `sticker`, `gif`. An upload’s type is inferred from the file: GIF stays `gif`, other images become `image`, video becomes `video`.

Allowed upload types: JPEG, PNG, GIF, WebP, MP4, WebM, QuickTime, AVI. Files are saved in `backend/uploads` and served at `/uploads/<filename>`.

### Templates

Database records for meme images. The in-browser generator does not read this list. It uses its own template set.

- `GET /templates` — query: `category`, `subcategory`
- `GET /templates/:id`
- `POST /templates` — auth. Body: `name`, `nameAr`, `image_url`, `category_id`, optional `subcategory_id` and `id`
- `PUT /templates/:id` — auth
- `DELETE /templates/:id` — auth

### Other

- `GET /api/health` — `{ "status": "ok" }`
- `GET /api/test` — confirms the server is up, no auth

## Project layout

```text
src/
  pages/Index.tsx            Browse page
  pages/MemeGenerator.tsx    Caption editor
  pages/Admin.tsx            Login and dashboard
  components/                Header, feed, cards, editor
  lib/api.ts                 API client, auth token, file URLs
backend/
  src/server.ts              Express app, sample data
  src/routes/                auth, categories, memes, templates
  src/db/                    MySQL pool and queries
  src/middleware/            auth and file upload
  uploads/                   Saved meme files
```

Frontend stack: Vite, React, TypeScript, React Router, Tailwind CSS, shadcn/ui.

Backend stack: Express, TypeScript, MySQL (`mysql2`), Multer for uploads.

Useful scripts:

```sh
npm run dev       # frontend
npm run build     # frontend production build
npm run lint

cd backend
npm run dev       # API with reload
npm run build     # compile TypeScript to dist/
npm start         # run dist/server.js
npm run seed:egypt  # add Egyptian categories and subcategories (safe to re-run)
```

## Notes

- Sample categories are inserted only when the categories table is empty. Later edits in admin, or in MySQL, are kept across restarts.
- Deleting a category deletes its subcategories and the memes in that category.
- Likes are not tied to a user. Each click on an unliked card calls the like endpoint once. Clicking again only changes the count on that card.
- The generator download is a canvas image. It does not create a meme in the database. To publish a meme on the browse page, upload it from `/admin`.
