import { attachDatabasePool } from "@vercel/functions";
import pg from "pg";

import type { Bookmark } from "./types.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. See backend/.env.example.");
}

export const pool = new pg.Pool({
  connectionString,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 5_000,
});
// Without a listener, a dropped idle connection would crash the process.
pool.on("error", (error) => console.error("Idle database client error", error));
// On Vercel, closes idle connections before the function is suspended.
attachDatabasePool(pool);

export interface BookmarkRow {
  id: string;
  visitor_id: string;
  title: string;
  url: string;
  domain: string;
  description: string;
  icon_url: string | null;
  icon_bg: string;
  tags: string[];
  view_count: number;
  last_visited_at: Date | null;
  created_at: Date;
  is_pinned: boolean;
  is_archived: boolean;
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
    tags: row.tags,
    viewCount: row.view_count,
    lastVisitedAt: row.last_visited_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
    isPinned: row.is_pinned,
    isArchived: row.is_archived,
  };
}

/** Runs `work` in a transaction on a single client. */
export async function withTransaction<T>(
  work: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  let broken: Error | undefined;
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch((rollbackError: Error) => {
      broken = rollbackError;
    });
    throw error;
  } finally {
    // Passing an error discards the connection instead of reusing it.
    client.release(broken);
  }
}
