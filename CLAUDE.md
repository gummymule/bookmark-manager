@AGENTS.md

# Bookmark Manager
Full-stack bookmark app based on the Frontend Mentor challenge.

## Stack
- Frontend: Next.js 16, TypeScript, Tailwind, shadcn/ui (Base UI primitives, not Radix)
- Backend (backend/): Node.js, Express 5, TypeScript, PostgreSQL
  (pg, no ORM), no login: visitors are identified by a cookie
- Hosting: two Vercel projects (root and backend/), database on Neon

## Before writing code
- Next 16 changes APIs from older versions. Read the relevant guide in
  node_modules/next/dist/docs/ first. Don't rely on memory.

## Conventions
- Frontend: components are grouped by area: components/bookmarks,
  components/layout, components/ui (shadcn). Shared logic is in lib/, types
  in types/. Reuse existing components (AppShell, BookmarkCard) before
  creating new ones.
- Backend: small API, SQL lives in the route handlers. Always use
  parameterized queries. Don't add layers unless asked.
- Every bookmark query must filter by visitor_id. Add a test to
  backend/test/ for any new route.
- Schema changes go in backend/src/migrate.ts (`npm run migrate`), never at
  startup.
- backend/src/app.ts is the Vercel entry; index.ts is the local server. Keep
  .ts extensions on relative imports.
- The frontend calls relative /api paths, proxied to API_URL in next.config.ts.

## Scope
- Add, edit, archive/unarchive, delete, pin, copy URL, visit tracking,
  search by title, sort, tag filter, light/dark theme.
- All of these are already built. Extend the app, don't rewrite it.

## Done means
- Frontend: `npm run lint` and `npm run build` pass
- Backend: `cd backend && npm run typecheck` and `npm test` pass (tests need
  Postgres: `docker compose up -d --wait`, then `npm run migrate`)
