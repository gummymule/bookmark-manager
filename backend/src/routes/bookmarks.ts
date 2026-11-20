import { randomUUID } from "node:crypto";
import { Router } from "express";

import { db, insertBookmark, rowToBookmark, type BookmarkRow } from "../db.ts";
import type { Bookmark, SortOption, Tag } from "../types.ts";
import { parseBookmarkBody, parseSort, ValidationError } from "../validation.ts";

export const bookmarksRouter = Router();

const ICON_BACKGROUNDS = [
  "#E4E7F2",
  "#E8F7FE",
  "#F4EDE4",
  "#E6F4EA",
  "#FDECEC",
  "#FFF4DB",
  "#EDE7F6",
  "#E0F2F1",
];

function iconBackgroundFor(domain: string): string {
  let hash = 0;
  for (const char of domain) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return ICON_BACKGROUNDS[hash % ICON_BACKGROUNDS.length];
}

function domainOf(url: URL): string {
  return url.hostname.replace(/^www\./, "");
}

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getRow(id: string): BookmarkRow {
  const row = db.prepare("SELECT * FROM bookmarks WHERE id = ?").get(id) as
    | BookmarkRow
    | undefined;
  if (!row) throw new HttpError(404, "Bookmark not found");
  return row;
}

function assertUrlAvailable(url: string, exceptId?: string) {
  const existing = db
    .prepare("SELECT id FROM bookmarks WHERE url = ?")
    .get(url) as { id: string } | undefined;
  if (existing && existing.id !== exceptId) {
    throw new ValidationError({ url: "This URL is already bookmarked" });
  }
}

export function sortBookmarks(list: Bookmark[], sort: SortOption): Bookmark[] {
  const compare: Record<SortOption, (a: Bookmark, b: Bookmark) => number> = {
    "recently-added": (a, b) => b.createdAt.localeCompare(a.createdAt),
    "recently-visited": (a, b) =>
      (b.lastVisitedAt ?? "").localeCompare(a.lastVisitedAt ?? ""),
    "most-visited": (a, b) => b.viewCount - a.viewCount,
  };
  return [...list].sort(
    (a, b) => Number(b.isPinned) - Number(a.isPinned) || compare[sort](a, b),
  );
}

/**
 * GET /api/bookmarks
 *   ?archived=true|false|all   (default false)
 *   ?q=search title
 *   ?tags=CSS,Tools            (bookmark must have every listed tag)
 *   ?sort=recently-added|recently-visited|most-visited
 */
bookmarksRouter.get("/", (req, res) => {
  const archived = String(req.query.archived ?? "false");
  const query = String(req.query.q ?? "").trim().toLowerCase();
  const tags = String(req.query.tags ?? "")
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
  const sort = parseSort(req.query.sort);

  const rows =
    archived === "all"
      ? (db.prepare("SELECT * FROM bookmarks").all() as unknown as BookmarkRow[])
      : (db
          .prepare("SELECT * FROM bookmarks WHERE is_archived = ?")
          .all(archived === "true" ? 1 : 0) as unknown as BookmarkRow[]);

  const filtered = rows.map(rowToBookmark).filter((bookmark) => {
    if (query && !bookmark.title.toLowerCase().includes(query)) return false;
    if (tags.length === 0) return true;
    const own = new Set(bookmark.tags.map((tag) => tag.toLowerCase()));
    return tags.every((tag) => own.has(tag));
  });

  res.json(sortBookmarks(filtered, sort));
});

bookmarksRouter.get("/tags", (req, res) => {
  const includeArchived = req.query.archived === "true";
  const rows = db
    .prepare(
      includeArchived
        ? "SELECT tags FROM bookmarks"
        : "SELECT tags FROM bookmarks WHERE is_archived = 0",
    )
    .all() as { tags: string }[];

  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const tag of JSON.parse(row.tags) as string[]) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const result: Tag[] = [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(result);
});

bookmarksRouter.get("/:id", (req, res) => {
  res.json(rowToBookmark(getRow(req.params.id)));
});

bookmarksRouter.post("/", (req, res) => {
  const input = parseBookmarkBody(req.body);
  assertUrlAvailable(input.url);

  const domain = domainOf(input.normalizedUrl);
  const bookmark: Bookmark = {
    id: randomUUID(),
    title: input.title,
    url: input.url,
    domain,
    description: input.description,
    iconBg: iconBackgroundFor(domain),
    tags: input.tags,
    viewCount: 0,
    lastVisitedAt: null,
    createdAt: new Date().toISOString(),
    isPinned: false,
    isArchived: false,
  };
  insertBookmark(bookmark);
  res.status(201).json(bookmark);
});

bookmarksRouter.patch("/:id", (req, res) => {
  const current = rowToBookmark(getRow(req.params.id));
  const patch = parseBookmarkBody(req.body, true);
  if (patch.url) assertUrlAvailable(patch.url, current.id);

  const next: Bookmark = {
    ...current,
    ...(patch.title !== undefined && { title: patch.title }),
    ...(patch.description !== undefined && { description: patch.description }),
    ...(patch.tags !== undefined && { tags: patch.tags }),
    ...(patch.isPinned !== undefined && { isPinned: patch.isPinned }),
    ...(patch.isArchived !== undefined && { isArchived: patch.isArchived }),
  };
  if (patch.url && patch.normalizedUrl && patch.url !== current.url) {
    next.url = patch.url;
    next.domain = domainOf(patch.normalizedUrl);
    next.iconBg = iconBackgroundFor(next.domain);
    delete next.iconUrl;
  }
  // Archived bookmarks are never pinned.
  if (next.isArchived) next.isPinned = false;

  db.prepare(
    `UPDATE bookmarks SET
       title = :title, url = :url, domain = :domain, description = :description,
       icon_url = :iconUrl, icon_bg = :iconBg, tags = :tags,
       is_pinned = :isPinned, is_archived = :isArchived
     WHERE id = :id`,
  ).run({
    id: next.id,
    title: next.title,
    url: next.url,
    domain: next.domain,
    description: next.description,
    iconUrl: next.iconUrl ?? null,
    iconBg: next.iconBg,
    tags: JSON.stringify(next.tags),
    isPinned: next.isPinned ? 1 : 0,
    isArchived: next.isArchived ? 1 : 0,
  });

  res.json(next);
});

/** Records a visit: increments the view count and stamps the visit time. */
bookmarksRouter.post("/:id/visit", (req, res) => {
  getRow(req.params.id);
  db.prepare(
    `UPDATE bookmarks
       SET view_count = view_count + 1, last_visited_at = ?
     WHERE id = ?`,
  ).run(new Date().toISOString(), req.params.id);
  res.json(rowToBookmark(getRow(req.params.id)));
});

bookmarksRouter.delete("/:id", (req, res) => {
  getRow(req.params.id);
  db.prepare("DELETE FROM bookmarks WHERE id = ?").run(req.params.id);
  res.status(204).end();
});

export { HttpError };
