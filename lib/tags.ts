import { Bookmark, Tag } from "@/types/bookmark";

/** Counts tags across bookmarks in the given view (active by default, or archived). */
export function getTagCounts(
  bookmarks: Bookmark[],
  { archived = false }: { archived?: boolean } = {},
): Tag[] {
  const counts = new Map<string, number>();

  for (const bookmark of bookmarks) {
    if (bookmark.isArchived !== archived) continue;
    for (const tag of bookmark.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Splits a comma-separated tag string into unique, trimmed, capitalised tags. */
export function parseTagInput(value: string): string[] {
  const seen = new Map<string, string>();
  for (const raw of value.split(",")) {
    const tag = raw.trim().replace(/\s+/g, " ");
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (!seen.has(key)) seen.set(key, tag.charAt(0).toUpperCase() + tag.slice(1));
  }
  return [...seen.values()];
}
