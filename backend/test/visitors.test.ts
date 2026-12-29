import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { after, before, describe, test } from "node:test";

import app from "../src/app.ts";
import { pool } from "../src/db.ts";
import { seedBookmarks } from "../src/seed-data.ts";
import type { Bookmark, Tag } from "../src/types.ts";

// Needs a migrated database. Only visitors created here are ever deleted.
const createdVisitors: string[] = [];
let server: ReturnType<typeof app.listen>;
let baseUrl: string;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  await pool.query("DELETE FROM visitors WHERE id = ANY($1::uuid[])", [
    createdVisitors,
  ]);
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

class Visitor {
  readonly id: string = randomUUID();

  constructor() {
    createdVisitors.push(this.id);
  }

  request(method: string, path = "", body?: unknown): Promise<Response> {
    return fetch(`${baseUrl}/api/bookmarks${path}`, {
      method,
      headers: {
        Cookie: `visitor_id=${this.id}`,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async list(): Promise<Bookmark[]> {
    const response = await this.request("GET", "?archived=all");
    assert.equal(response.status, 200);
    return (await response.json()) as Bookmark[];
  }

  async create(overrides: Partial<Bookmark> = {}): Promise<Bookmark> {
    const response = await this.request("POST", "", {
      title: "Private",
      description: "Only mine",
      url: `https://example.com/${randomUUID()}`,
      tags: ["Secret"],
      ...overrides,
    });
    assert.equal(response.status, 201);
    return (await response.json()) as Bookmark;
  }

  async get(id: string): Promise<Bookmark> {
    const response = await this.request("GET", `/${id}`);
    assert.equal(response.status, 200);
    return (await response.json()) as Bookmark;
  }
}

async function assertNotFound(response: Response) {
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Bookmark not found" });
}

describe("one visitor can't reach another visitor's bookmarks", () => {
  const alice = new Visitor();
  const bob = new Visitor();
  let secret: Bookmark;

  before(async () => {
    secret = await alice.create();
  });

  test("list and title search", async () => {
    assert.ok((await alice.list()).some((b) => b.id === secret.id));

    const aliceIds = new Set((await alice.list()).map((b) => b.id));
    const bobList = await bob.list();
    assert.equal(bobList.length, seedBookmarks.length);
    assert.ok(bobList.every((b) => !aliceIds.has(b.id)));

    const search = await bob.request("GET", "?archived=all&q=private");
    assert.deepEqual(await search.json(), []);
  });

  test("tag counts", async () => {
    const tagsOf = async (visitor: Visitor) =>
      (await (await visitor.request("GET", "/tags?archived=true")).json()) as Tag[];
    assert.ok((await tagsOf(alice)).some((tag) => tag.name === "Secret"));
    assert.ok(!(await tagsOf(bob)).some((tag) => tag.name === "Secret"));
  });

  test("read", async () => {
    await assertNotFound(await bob.request("GET", `/${secret.id}`));
  });

  test("edit", async () => {
    await assertNotFound(
      await bob.request("PATCH", `/${secret.id}`, { title: "Hacked", isArchived: true }),
    );
    assert.deepEqual(await alice.get(secret.id), secret);
  });

  test("record a visit", async () => {
    await assertNotFound(await bob.request("POST", `/${secret.id}/visit`));
    assert.deepEqual(await alice.get(secret.id), secret);
  });

  test("delete", async () => {
    await assertNotFound(await bob.request("DELETE", `/${secret.id}`));
    assert.deepEqual(await alice.get(secret.id), secret);
  });

  test("the owner can still edit, visit and delete", async () => {
    const own = await alice.create();
    const edited = await alice.request("PATCH", `/${own.id}`, { title: "Renamed" });
    assert.deepEqual(await edited.json(), { ...own, title: "Renamed" });

    const visited = (await (
      await alice.request("POST", `/${own.id}/visit`)
    ).json()) as Bookmark;
    assert.equal(visited.viewCount, 1);

    assert.equal((await alice.request("DELETE", `/${own.id}`)).status, 204);
    await assertNotFound(await alice.request("GET", `/${own.id}`));
  });
});

test("a URL is unique per visitor, not globally", async () => {
  const [first, second] = [new Visitor(), new Visitor()];
  const url = `https://example.com/${"long/".repeat(1000)}${randomUUID()}`;
  await first.create({ url });
  await second.create({ url });

  const duplicate = await first.request("POST", "", {
    title: "Again",
    description: "Again",
    url,
    tags: ["Again"],
  });
  const expected = {
    error: "Validation failed",
    fields: { url: "This URL is already bookmarked" },
  };
  assert.equal(duplicate.status, 422);
  assert.deepEqual(await duplicate.json(), expected);

  const other = await first.create();
  const edited = await first.request("PATCH", `/${other.id}`, { url });
  assert.equal(edited.status, 422);
  assert.deepEqual(await edited.json(), expected);
});

test("simultaneous first requests seed the samples once", async () => {
  const visitor = new Visitor();
  const lists = await Promise.all(Array.from({ length: 10 }, () => visitor.list()));
  for (const list of lists) {
    assert.equal(list.length, seedBookmarks.length);
    assert.deepEqual(list, lists[0]);
  }
});

test("samples don't come back after deleting everything", async () => {
  const visitor = new Visitor();
  for (const { id } of await visitor.list()) {
    assert.equal((await visitor.request("DELETE", `/${id}`)).status, 204);
  }
  assert.deepEqual(await visitor.list(), []);
});

describe("visitor cookie", () => {
  async function firstVisit(cookie?: string) {
    const response = await fetch(`${baseUrl}/api/bookmarks`, {
      headers: cookie ? { Cookie: cookie } : {},
    });
    const header = response.headers.get("set-cookie") ?? "";
    const id = /^visitor_id=([\da-f-]{36});/.exec(header)?.[1];
    assert.ok(id, `unexpected Set-Cookie: ${header}`);
    createdVisitors.push(id);
    return { id, header };
  }

  test("is random, HttpOnly and SameSite=Lax", async () => {
    const [first, second] = [await firstVisit(), await firstVisit()];
    assert.notEqual(first.id, second.id);
    assert.match(first.header, /; HttpOnly/);
    assert.match(first.header, /; SameSite=Lax/);
    assert.doesNotMatch(first.header, /; Secure/);
  });

  test("is Secure in production", async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      assert.match((await firstVisit()).header, /; Secure/);
    } finally {
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    }
  });

  test("is replaced when it isn't a valid ID", async () => {
    await firstVisit("visitor_id=' OR 1=1 --");
  });
});
