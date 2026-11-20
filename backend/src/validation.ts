import type { BookmarkInput, BookmarkPatch, SortOption } from "./types.ts";

export const LIMITS = {
  title: 100,
  description: 280,
  tags: 10,
  tagLength: 30,
};

export const SORT_OPTIONS: SortOption[] = [
  "recently-added",
  "recently-visited",
  "most-visited",
];

export class ValidationError extends Error {
  readonly fields: Record<string, string>;

  constructor(fields: Record<string, string>) {
    super("Validation failed");
    this.fields = fields;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url;
  } catch {
    return null;
  }
}

export function normalizeTags(raw: unknown): string[] | null {
  const list =
    typeof raw === "string" ? raw.split(",") : Array.isArray(raw) ? raw : null;
  if (!list) return null;

  const seen = new Map<string, string>();
  for (const item of list) {
    if (typeof item !== "string") return null;
    const tag = item.trim().replace(/\s+/g, " ");
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (!seen.has(key)) seen.set(key, tag.charAt(0).toUpperCase() + tag.slice(1));
  }
  return [...seen.values()];
}

/**
 * Validates a full create payload, or a partial update payload when `partial` is true.
 */
export function parseBookmarkBody(
  body: unknown,
  partial: true,
): BookmarkPatch & { normalizedUrl?: URL };
export function parseBookmarkBody(
  body: unknown,
  partial?: false,
): BookmarkInput & { normalizedUrl: URL };
export function parseBookmarkBody(body: unknown, partial = false) {
  if (!isRecord(body)) {
    throw new ValidationError({ body: "Request body must be a JSON object" });
  }

  const errors: Record<string, string> = {};
  const result: BookmarkPatch & { normalizedUrl?: URL } = {};

  if (body.title !== undefined || !partial) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) errors.title = "Title is required";
    else if (title.length > LIMITS.title)
      errors.title = `Title must be ${LIMITS.title} characters or fewer`;
    else result.title = title;
  }

  if (body.description !== undefined || !partial) {
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    if (!description) errors.description = "Description is required";
    else if (description.length > LIMITS.description)
      errors.description = `Description must be ${LIMITS.description} characters or fewer`;
    else result.description = description;
  }

  if (body.url !== undefined || !partial) {
    const url = typeof body.url === "string" ? normalizeUrl(body.url) : null;
    if (!url) errors.url = "Please enter a valid URL";
    else {
      result.normalizedUrl = url;
      result.url = url.toString();
    }
  }

  if (body.tags !== undefined || !partial) {
    const tags = normalizeTags(body.tags ?? []);
    if (!tags) errors.tags = "Tags must be a list of strings";
    else if (tags.length === 0) errors.tags = "Add at least one tag";
    else if (tags.length > LIMITS.tags)
      errors.tags = `Use ${LIMITS.tags} tags or fewer`;
    else if (tags.some((tag) => tag.length > LIMITS.tagLength))
      errors.tags = `Each tag must be ${LIMITS.tagLength} characters or fewer`;
    else result.tags = tags;
  }

  for (const flag of ["isPinned", "isArchived"] as const) {
    if (body[flag] === undefined) continue;
    if (!partial) continue;
    if (typeof body[flag] !== "boolean") errors[flag] = `${flag} must be a boolean`;
    else result[flag] = body[flag];
  }

  if (Object.keys(errors).length > 0) throw new ValidationError(errors);
  return result;
}

export function parseSort(value: unknown): SortOption {
  return SORT_OPTIONS.includes(value as SortOption)
    ? (value as SortOption)
    : "recently-added";
}
