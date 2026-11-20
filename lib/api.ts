import type { Bookmark } from "@/types/bookmark";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError(
      0,
      "Can't reach the bookmark server. Check that the backend is running.",
    );
  }

  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.error ?? `Request failed (${response.status})`,
      body?.fields ?? {},
    );
  }
  return body as T;
}

export const api = {
  list: () => request<Bookmark[]>("/api/bookmarks?archived=all"),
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
