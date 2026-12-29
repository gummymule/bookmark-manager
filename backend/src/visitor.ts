import { randomUUID } from "node:crypto";
import type { RequestHandler, Response } from "express";

import { pool } from "./db.ts";
import { seedBookmarks } from "./seed-data.ts";

export const VISITOR_COOKIE = "visitor_id";
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

function readVisitorCookie(header: string | undefined): string | undefined {
  for (const pair of header?.split(";") ?? []) {
    const [name, value] = pair.trim().split("=");
    if (name === VISITOR_COOKIE && value && UUID.test(value)) {
      return value.toLowerCase();
    }
  }
  return undefined;
}

/**
 * Creates the visitor and their sample bookmarks in one atomic statement. The
 * samples are only inserted along with a new visitor row, so if two requests
 * race, the second waits for the first and then inserts nothing. The visitor
 * row outlives the bookmarks, so deleting everything never seeds again.
 */
async function ensureVisitor(visitorId: string): Promise<void> {
  const existing = await pool.query("SELECT 1 FROM visitors WHERE id = $1", [
    visitorId,
  ]);
  if (existing.rows.length > 0) return;

  const samples = seedBookmarks.map((bookmark) => ({
    id: randomUUID(),
    title: bookmark.title,
    // Same normalized form the API stores, so duplicate checks match.
    url: new URL(bookmark.url).toString(),
    domain: bookmark.domain,
    description: bookmark.description,
    icon_url: bookmark.iconUrl ?? null,
    icon_bg: bookmark.iconBg,
    tags: bookmark.tags,
    view_count: bookmark.viewCount,
    // Date-only strings parse as UTC, whatever the database time zone is.
    last_visited_at: bookmark.lastVisitedAt && new Date(bookmark.lastVisitedAt),
    created_at: new Date(bookmark.createdAt),
    is_pinned: bookmark.isPinned,
    is_archived: bookmark.isArchived,
  }));

  await pool.query(
    `WITH new_visitor AS (
       INSERT INTO visitors (id) VALUES ($1)
       ON CONFLICT (id) DO NOTHING
       RETURNING id
     )
     INSERT INTO bookmarks (
       visitor_id, id, title, url, domain, description, icon_url, icon_bg, tags,
       view_count, last_visited_at, created_at, is_pinned, is_archived
     )
     SELECT new_visitor.id, sample.*
     FROM new_visitor
     CROSS JOIN jsonb_to_recordset($2::jsonb) AS sample (
       id text, title text, url text, domain text, description text,
       icon_url text, icon_bg text, tags jsonb, view_count integer,
       last_visited_at timestamptz, created_at timestamptz,
       is_pinned boolean, is_archived boolean
     )`,
    [visitorId, JSON.stringify(samples)],
  );
}

/** Identifies the visitor by cookie, creating one on their first request. */
export const identifyVisitor: RequestHandler = async (req, res, next) => {
  const visitorId = readVisitorCookie(req.headers.cookie) ?? randomUUID();
  await ensureVisitor(visitorId);

  res.locals.visitorId = visitorId;
  // Sent on every response so the expiry keeps moving for active visitors.
  res.cookie(VISITOR_COOKIE, visitorId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ONE_YEAR_MS,
    path: "/",
  });
  // Responses are personal, so no CDN or proxy may cache them.
  res.set("Cache-Control", "private, no-store");
  next();
};

export function visitorIdOf(res: Response): string {
  return res.locals.visitorId as string;
}
