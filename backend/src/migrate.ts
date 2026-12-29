import pg from "pg";

// Neon recommends a direct (non-pooled) connection for schema changes.
const connectionString =
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. See backend/.env.example.");
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  // Sent as one query, so Postgres runs it as a single transaction.
  await client.query(`
    CREATE TABLE IF NOT EXISTS visitors (
      id         uuid PRIMARY KEY,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      id              text PRIMARY KEY,
      visitor_id      uuid NOT NULL REFERENCES visitors (id) ON DELETE CASCADE,
      title           text NOT NULL,
      url             text NOT NULL,
      domain          text NOT NULL,
      description     text NOT NULL DEFAULT '',
      icon_url        text,
      icon_bg         text NOT NULL,
      tags            jsonb NOT NULL DEFAULT '[]',
      view_count      integer NOT NULL DEFAULT 0,
      last_visited_at timestamptz,
      created_at      timestamptz NOT NULL DEFAULT now(),
      is_pinned       boolean NOT NULL DEFAULT false,
      is_archived     boolean NOT NULL DEFAULT false
    );

    -- Hashed because Postgres can't index very long text values.
    CREATE UNIQUE INDEX IF NOT EXISTS bookmarks_visitor_url_key
      ON bookmarks (visitor_id, md5(url));
  `);
  console.log("Database schema is up to date.");
} finally {
  await client.end();
}
