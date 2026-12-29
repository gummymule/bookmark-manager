import { randomUUID } from "node:crypto";
import { Router } from "express";

import {
  pool,
  rowToBookmark,
  withTransaction,
  type BookmarkRow,
} from "../db.ts";
import type { Bookmark, SortOption, Tag } from "../types.ts";
import { parseBookmarkBody, parseSort, ValidationError } from "../validation.ts";
import { visitorIdOf } from "../visitor.ts";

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

// Another visitor's bookmark is reported exactly like one that doesn't exist.
function firstRow(rows: BookmarkRow[]): BookmarkRow {
  if (rows.length === 0) throw new HttpError(404, "Bookmark not found");
  return rows[0];
}

/** Turns a violation of the unique (visitor, url) index into a field error. */
function rethrowDuplicateUrl(error: unknown): never {
  const { code, constraint } = error as { code?: string; constraint?: string };
  if (code === "23505" && constraint === "bookmarks_visitor_url_key") {
    throw new ValidationError({ url: "This URL is already bookmarked" });
  }
  throw error;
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
bookmarksRouter.get("/", async (req, res) => {
  const archived = String(req.query.archived ?? "false");
  const query = String(req.query.q ?? "").trim().toLowerCase();
  const tags = String(req.query.tags ?? "")
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
  const sort = parseSort(req.query.sort);

  const { rows } = await pool.query<BookmarkRow>(
    `SELECT * FROM bookmarks
     WHERE visitor_id = $1 AND ($2::boolean IS NULL OR is_archived = $2)
     ORDER BY created_at, id`,
    [visitorIdOf(res), archived === "all" ? null : archived === "true"],
  );

  const filtered = rows.map(rowToBookmark).filter((bookmark) => {
    if (query && !bookmark.title.toLowerCase().includes(query)) return false;
    if (tags.length === 0) return true;
    const own = new Set(bookmark.tags.map((tag) => tag.toLowerCase()));
    return tags.every((tag) => own.has(tag));
  });

  res.json(sortBookmarks(filtered, sort));
});

bookmarksRouter.get("/tags", async (req, res) => {
  const includeArchived = req.query.archived === "true";
  const { rows } = await pool.query<Pick<BookmarkRow, "tags">>(
    `SELECT tags FROM bookmarks
     WHERE visitor_id = $1 AND ($2 OR NOT is_archived)`,
    [visitorIdOf(res), includeArchived],
  );

  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const tag of row.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const result: Tag[] = [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(result);
});

bookmarksRouter.get("/:id", async (req, res) => {
  const { rows } = await pool.query<BookmarkRow>(
    "SELECT * FROM bookmarks WHERE id = $1 AND visitor_id = $2",
    [req.params.id, visitorIdOf(res)],
  );
  res.json(rowToBookmark(firstRow(rows)));
});

bookmarksRouter.post("/", async (req, res) => {
  const input = parseBookmarkBody(req.body);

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
  await pool
    .query(
      `INSERT INTO bookmarks (
         id, visitor_id, title, url, domain, description, icon_bg, tags, created_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        bookmark.id,
        visitorIdOf(res),
        bookmark.title,
        bookmark.url,
        bookmark.domain,
        bookmark.description,
        bookmark.iconBg,
        JSON.stringify(bookmark.tags),
        bookmark.createdAt,
      ],
    )
    .catch(rethrowDuplicateUrl);
  res.status(201).json(bookmark);
});

bookmarksRouter.patch("/:id", async (req, res) => {
  const visitorId = visitorIdOf(res);

  const updated = await withTransaction(async (client) => {
    // Locked so that two edits at once can't overwrite each other's fields.
    const { rows } = await client.query<BookmarkRow>(
      "SELECT * FROM bookmarks WHERE id = $1 AND visitor_id = $2 FOR UPDATE",
      [req.params.id, visitorId],
    );
    const current = rowToBookmark(firstRow(rows));
    const patch = parseBookmarkBody(req.body, true);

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

    await client.query(
      `UPDATE bookmarks SET
         title = $3, url = $4, domain = $5, description = $6, icon_url = $7,
         icon_bg = $8, tags = $9, is_pinned = $10, is_archived = $11
       WHERE id = $1 AND visitor_id = $2`,
      [
        next.id,
        visitorId,
        next.title,
        next.url,
        next.domain,
        next.description,
        next.iconUrl ?? null,
        next.iconBg,
        JSON.stringify(next.tags),
        next.isPinned,
        next.isArchived,
      ],
    );
    return next;
  }).catch(rethrowDuplicateUrl);

  res.json(updated);
});

/** Records a visit: increments the view count and stamps the visit time. */
bookmarksRouter.post("/:id/visit", async (req, res) => {
  const { rows } = await pool.query<BookmarkRow>(
    `UPDATE bookmarks
       SET view_count = view_count + 1, last_visited_at = $3
     WHERE id = $1 AND visitor_id = $2
     RETURNING *`,
    [req.params.id, visitorIdOf(res), new Date()],
  );
  res.json(rowToBookmark(firstRow(rows)));
});

bookmarksRouter.delete("/:id", async (req, res) => {
  const { rows } = await pool.query<BookmarkRow>(
    "DELETE FROM bookmarks WHERE id = $1 AND visitor_id = $2 RETURNING *",
    [req.params.id, visitorIdOf(res)],
  );
  firstRow(rows);
  res.status(204).end();
});

export { HttpError };
