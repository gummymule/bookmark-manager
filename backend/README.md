# Bookmark Manager API

An Express 5 API backed by SQLite through Node's built-in `node:sqlite`, so there are no native modules to compile. It runs the TypeScript directly with Node's type stripping, so there's no build step.

```bash
npm install
npm run dev        # watch mode on http://localhost:4000
npm run seed       # reset the database to the sample data
npm run typecheck
```

The database file is `data/bookmarks.db`. It is created and seeded automatically on first start.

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

Validation errors return `422` with `{ error, fields: { field: message } }`. A URL that is already bookmarked is rejected with a `fields.url` message. Archiving a bookmark also unpins it.
