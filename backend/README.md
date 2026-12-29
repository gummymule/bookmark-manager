# Bookmark Manager API

An Express 5 API backed by PostgreSQL through `pg`. Locally, Node 24 runs the TypeScript directly, so there's no build step. On Vercel, the entry file is `src/app.ts`, which exports the app; `src/index.ts` only starts the local server.

```bash
npm install
cp .env.example .env
docker compose up -d --wait   # local Postgres, or set DATABASE_URL to a Neon database
npm run migrate               # create the tables (safe to run again)
npm run dev                   # watch mode on http://localhost:4000
npm test                      # needs a migrated database
npm run typecheck
```

The tests use the database in `DATABASE_URL` and delete only the visitors they create.

Keep the `.ts` extension on relative imports: Node needs it locally, and `rewriteRelativeImportExtensions` turns it into `.js` in Vercel's build. `typeRoots` is also there for Vercel, whose build can't find `@types/node` without it.

## Visitors

There is no login. The first request to `/api/bookmarks` sets a random ID in a `visitor_id` cookie (HttpOnly, SameSite=Lax, and Secure in production) and adds the sample bookmarks for that visitor. This happens once, so deleting every bookmark leaves the list empty.

Every query filters by `visitor_id`. Another visitor's bookmark returns `404`, the same as one that doesn't exist.

## Endpoints

| Method | Path                        | Description |
| ------ | --------------------------- | ----------- |
| GET    | `/api/health`               | Health check |
| GET    | `/api/bookmarks`            | List bookmarks. Query: `archived=true\|false\|all` (default `false`), `q` (title search), `tags=CSS,Tools` (must have all), `sort=recently-added\|recently-visited\|most-visited` |
| GET    | `/api/bookmarks/tags`       | Tag counts (`?archived=true` includes archived bookmarks) |
| GET    | `/api/bookmarks/:id`        | Get one bookmark |
| POST   | `/api/bookmarks`            | Create `{ title, description, url, tags }` |
| PATCH  | `/api/bookmarks/:id`        | Update any of `title, description, url, tags, isPinned, isArchived` |
| POST   | `/api/bookmarks/:id/visit`  | Record a visit (view count + 1, last visited = now) |
| DELETE | `/api/bookmarks/:id`        | Delete permanently |

Validation errors return `422` with `{ error, fields: { field: message } }`. A URL the visitor has already bookmarked is rejected with a `fields.url` message. Archiving a bookmark also unpins it.
