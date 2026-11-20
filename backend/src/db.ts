import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { seedBookmarks } from "./seed-data.ts";
import type { Bookmark } from "./types.ts";

const backendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const databasePath = resolve(
  backendRoot,
  process.env.DATABASE_PATH ?? "data/bookmarks.db",
);

mkdirSync(dirname(databasePath), { recursive: true });

export const db = new DatabaseSync(databasePath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS bookmarks (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    url             TEXT NOT NULL UNIQUE,
    domain          TEXT NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    icon_url        TEXT,
    icon_bg         TEXT NOT NULL,
    tags            TEXT NOT NULL DEFAULT '[]',
    view_count      INTEGER NOT NULL DEFAULT 0,
    last_visited_at TEXT,
    created_at      TEXT NOT NULL,
    is_pinned       INTEGER NOT NULL DEFAULT 0,
    is_archived     INTEGER NOT NULL DEFAULT 0
  );
`);

export interface BookmarkRow {
  id: string;
  title: string;
  url: string;
  domain: string;
  description: string;
  icon_url: string | null;
  icon_bg: string;
  tags: string;
  view_count: number;
  last_visited_at: string | null;
  created_at: string;
  is_pinned: number;
  is_archived: number;
}

export function rowToBookmark(row: BookmarkRow): Bookmark {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    domain: row.domain,
    description: row.description,
    ...(row.icon_url ? { iconUrl: row.icon_url } : {}),
    iconBg: row.icon_bg,
    tags: JSON.parse(row.tags) as string[],
    viewCount: row.view_count,
    lastVisitedAt: row.last_visited_at,
    createdAt: row.created_at,
    isPinned: row.is_pinned === 1,
    isArchived: row.is_archived === 1,
  };
}

const insertStatement = db.prepare(`
  INSERT INTO bookmarks (
    id, title, url, domain, description, icon_url, icon_bg, tags,
    view_count, last_visited_at, created_at, is_pinned, is_archived
  ) VALUES (
    :id, :title, :url, :domain, :description, :iconUrl, :iconBg, :tags,
    :viewCount, :lastVisitedAt, :createdAt, :isPinned, :isArchived
  )
`);

export function insertBookmark(bookmark: Bookmark): void {
  insertStatement.run({
    id: bookmark.id,
    title: bookmark.title,
    url: bookmark.url,
    domain: bookmark.domain,
    description: bookmark.description,
    iconUrl: bookmark.iconUrl ?? null,
    iconBg: bookmark.iconBg,
    tags: JSON.stringify(bookmark.tags),
    viewCount: bookmark.viewCount,
    lastVisitedAt: bookmark.lastVisitedAt,
    createdAt: bookmark.createdAt,
    isPinned: bookmark.isPinned ? 1 : 0,
    isArchived: bookmark.isArchived ? 1 : 0,
  });
}

export function seedDatabase({ reset = false } = {}): number {
  if (reset) {
    db.exec("DELETE FROM bookmarks");
  }

  const { count } = db
    .prepare("SELECT COUNT(*) AS count FROM bookmarks")
    .get() as { count: number };
  if (count > 0) return 0;

  db.exec("BEGIN");
  try {
    for (const bookmark of seedBookmarks) {
      // Store URLs in the same normalized form the API produces, so duplicate checks match.
      insertBookmark({ ...bookmark, url: new URL(bookmark.url).toString() });
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return seedBookmarks.length;
}
