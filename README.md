# Bookmark Manager

**[Live demo](https://bookmark-manager-opal-chi.vercel.app/)**: no sign-up needed. Each visitor gets a private workspace.

![Bookmark Manager screenshot](docs/screenshot.png)

A solution to the [Frontend Mentor Bookmark Manager challenge](https://www.frontendmentor.io/challenges/bookmark-manager-app).

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS v4, shadcn/ui on Base UI
- **Backend:** Express 5 REST API with PostgreSQL (`pg`) in [`backend/`](backend/README.md)
- **Hosting:** Vercel (frontend and API) and Neon Postgres

## Features

- No sign-up: each visitor gets a private collection, identified by a cookie and pre-filled with sample bookmarks
- Add, edit, archive, restore and permanently delete bookmarks
- Search by title, and filter by one or more tags (a bookmark must have every selected tag)
- Sort by recently added, recently visited or most visited. Pinned bookmarks always come first.
- Pin and unpin bookmarks, copy a URL, and visit a site (visits update the view count and last-visited date)
- Light and dark themes, saved in the browser, with no flash on load
- Responsive layout: a sidebar on desktop and a drawer on mobile and tablet
- Toast notifications and confirmation dialogs for destructive actions

## Technical decisions

- **Per-visitor isolation in SQL:** every bookmark query filters by `visitor_id`, so requesting another visitor's bookmark returns the same `404` as one that doesn't exist. [Tests](backend/test/visitors.test.ts) cover this.
- **Atomic seeding:** a new visitor and their sample bookmarks are created in [one SQL statement](backend/src/visitor.ts). If several first requests arrive with the same visitor ID, the samples are still added only once.
- **First-party cookie:** the browser only calls relative `/api` paths, and a [Next.js rewrite](next.config.ts) proxies them to the API. The frontend and API are deployed separately, but the visitor cookie stays first-party.
- **Row locking on edits:** an edit reads the bookmark with `SELECT ... FOR UPDATE` and saves it in the [same transaction](backend/src/routes/bookmarks.ts), so two simultaneous edits can't overwrite each other's fields.

## Getting started

Requires Node.js 24, and Docker for the local Postgres database. To use a [Neon](https://neon.com) database instead, set its connection string as `DATABASE_URL` in `backend/.env` and skip the `docker compose` step.

```bash
# 1. Install dependencies
npm install
npm --prefix backend install

# 2. Start Postgres and create the tables
cp backend/.env.example backend/.env
docker compose -f backend/docker-compose.yml up -d --wait
npm --prefix backend run migrate

# 3. Start the API on http://localhost:4000
npm run backend

# 4. In another terminal, start the app on http://localhost:3000
npm run dev
```

### Configuration

| Where          | Variable                | Default                                   |
| -------------- | ----------------------- | ----------------------------------------- |
| `.env.local`   | `API_URL`               | `http://localhost:4000`                   |
| `backend/.env` | `DATABASE_URL`          | none, required                            |
| `backend/.env` | `DATABASE_URL_UNPOOLED` | `DATABASE_URL` (only used by `migrate`)   |
| `backend/.env` | `PORT`                  | `4000` (local only)                       |

The browser only calls relative `/api` paths. A rewrite in `next.config.ts` proxies them to `API_URL`, which keeps the visitor cookie first-party.

## Deployment

The app runs as two Vercel projects from this repository, with the database on Neon.

1. **Database:** create a Neon project and copy both connection strings, pooled (the host contains `-pooler`) and direct.
2. **Tables:** put them in `backend/.env` as `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct), then run `npm --prefix backend run migrate`. Run it again whenever the schema changes; deployments don't run it.
3. **Backend project:** import the repository with `backend` as the root directory, and set `DATABASE_URL` to the pooled string. After deploying, check `https://<backend-domain>/api/health`.
4. **Frontend project:** import the repository again with the default root directory, and set `API_URL` to the backend's production domain, for example `https://<backend-domain>`.

`API_URL` is read at build time, so redeploy the frontend after changing it. Use the backend's production domain, not a preview URL, because Vercel may put preview URLs behind a login.

There are no accounts: a visitor who clears their cookies loses access to their bookmarks. The API has no rate limiting, and every request without a cookie creates a visitor.

## Project structure

```
app/                  routes: / (home) and /archived
components/bookmarks/ cards, list, form and confirm dialogs, state provider
components/layout/    app shell, sidebar, header
components/ui/        shadcn/ui primitives
lib/                  API client, filtering and sorting, tags, theme
backend/              Express + PostgreSQL API
```
