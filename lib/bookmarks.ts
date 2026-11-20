import type { Bookmark } from "@/types/bookmark";

export type SortOption = "recently-added" | "recently-visited" | "most-visited";

export const SORT_LABELS: Record<SortOption, string> = {
  "recently-added": "Recently added",
  "recently-visited": "Recently visited",
  "most-visited": "Most visited",
};

const comparators: Record<SortOption, (a: Bookmark, b: Bookmark) => number> = {
  "recently-added": (a, b) => b.createdAt.localeCompare(a.createdAt),
  "recently-visited": (a, b) =>
    (b.lastVisitedAt ?? "").localeCompare(a.lastVisitedAt ?? ""),
  "most-visited": (a, b) => b.viewCount - a.viewCount,
};

export interface BookmarkFilters {
  archived: boolean;
  query: string;
  tags: string[];
  sort: SortOption;
}

/**
 * Filters bookmarks for a view. A bookmark must match the title search and
 * contain every selected tag. Pinned bookmarks always come first.
 */
export function selectBookmarks(
  bookmarks: Bookmark[],
  { archived, query, tags, sort }: BookmarkFilters,
): Bookmark[] {
  const needle = query.trim().toLowerCase();
  const wanted = tags.map((tag) => tag.toLowerCase());

  return bookmarks
    .filter((bookmark) => {
      if (bookmark.isArchived !== archived) return false;
      if (needle && !bookmark.title.toLowerCase().includes(needle)) return false;
      if (wanted.length === 0) return true;
      const own = new Set(bookmark.tags.map((tag) => tag.toLowerCase()));
      return wanted.every((tag) => own.has(tag));
    })
    .sort(
      (a, b) =>
        Number(b.isPinned) - Number(a.isPinned) || comparators[sort](a, b),
    );
}

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const dayMonthYear = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Formats a date as "23 Sep", adding the year when it isn't the current one. */
export function formatShortDate(value: string | null): string {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.getFullYear() === new Date().getFullYear()
    ? dayMonth.format(date)
    : dayMonthYear.format(date);
}

export function faviconUrl(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}
