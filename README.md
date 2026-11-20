# Bookmark Manager

A solution to the [Frontend Mentor Bookmark Manager challenge](https://www.frontendmentor.io/challenges/bookmark-manager-app).

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS v4, shadcn/ui on Base UI
- **Backend:** Express 5 REST API with SQLite (`node:sqlite`) in [`backend/`](backend/README.md)

## Features

- Add, edit, archive, restore and permanently delete bookmarks
- Search by title, and filter by one or more tags (a bookmark must have every selected tag)
- Sort by recently added, recently visited or most visited. Pinned bookmarks always come first.
- Pin and unpin bookmarks, copy a URL, and visit a site (visits update the view count and last-visited date)
- Light and dark themes, saved in the browser, with no flash on load
- Responsive layout: a sidebar on desktop and a drawer on mobile and tablet
- Toast notifications and confirmation dialogs for destructive actions

## Getting started

Requires Node.js 22.13 or later (the backend uses the built-in `node:sqlite` module).

```bash
# 1. Install dependencies
npm install
npm --prefix backend install

# 2. Start the API on http://localhost:4000 (seeds sample data on first run)
npm run backend

# 3. In another terminal, start the app on http://localhost:3000
npm run dev
```

### Configuration

| Where      | Variable              | Default                 |
| ---------- | --------------------- | ----------------------- |
| `.env.local` | `NEXT_PUBLIC_API_URL` | `http://localhost:4000` |
| `backend/.env` | `PORT`, `CORS_ORIGIN`, `DATABASE_PATH` | see `backend/.env.example` |

## Project structure

```
app/                  routes: / (home) and /archived
components/bookmarks/ cards, list, form and confirm dialogs, state provider
components/layout/    app shell, sidebar, header
components/ui/        shadcn/ui primitives
lib/                  API client, filtering and sorting, tags, theme
backend/              Express + SQLite API
```
