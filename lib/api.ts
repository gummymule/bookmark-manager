import type { Bookmark } from "@/types/bookmark";

export interface BookmarkInput {
  title: string;
  description: string;
  url: string;
  tags: string[];
}

export type BookmarkPatch = Partial<BookmarkInput> & {
  isPinned?: boolean;
  isArchived?: boolean;
};

export class ApiError extends Error {
  readonly status: number;
  readonly fields: Record<string, string>;

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

function unreachable(): ApiError {
  return new ApiError(
    0,
    "Can't reach the bookmark server. Check that the backend is running.",
  );
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw unreachable();
  }

  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => null);
  // The API always answers in JSON, so this 5xx came from the proxy in front of it.
  if (response.status >= 500 && body === null) throw unreachable();
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.error ?? `Request failed (${response.status})`,
      body?.fields ?? {},
    );
  }
  return body as T;
}

let pendingList: Promise<Bookmark[]> | null = null;

/**
 * Overlapping calls share one request. A new visitor gets their cookie from the
 * first response, so two requests at once would create two visitors.
 */
function list(): Promise<Bookmark[]> {
  pendingList ??= request<Bookmark[]>("/api/bookmarks?archived=all").finally(() => {
    pendingList = null;
  });
  return pendingList;
}

export const api = {
  list,
  create: (input: BookmarkInput) =>
    request<Bookmark>("/api/bookmarks", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  update: (id: string, patch: BookmarkPatch) =>
    request<Bookmark>(`/api/bookmarks/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  visit: (id: string) =>
    request<Bookmark>(`/api/bookmarks/${encodeURIComponent(id)}/visit`, {
      method: "POST",
    }),
  remove: (id: string) =>
    request<void>(`/api/bookmarks/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};
