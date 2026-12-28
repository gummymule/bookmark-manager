@AGENTS.md

# Bookmark Manager
Full-stack bookmark app based on the Frontend Mentor challenge.

## Stack
- Frontend: Next.js 16, TypeScript, Tailwind, shadcn/ui (Base UI primitives, not Radix)
- Backend (backend/): Node.js, Express 5, TypeScript, SQLite (node:sqlite, no ORM), no auth yet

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

## Scope
- Add, edit, archive/unarchive, delete, pin, copy URL, visit tracking,
  search by title, sort, tag filter, light/dark theme.
- All of these are already built. Extend the app, don't rewrite it.

## Done means
- Frontend: `npm run lint` and `npm run build` pass
- Backend: `cd backend && npm run typecheck` passes
