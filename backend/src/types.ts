export interface Bookmark {
  id: string;
  title: string;
  url: string;
  domain: string;
  description: string;
  iconUrl?: string;
  iconBg: string;
  tags: string[];
  viewCount: number;
  lastVisitedAt: string | null;
  createdAt: string;
  isPinned: boolean;
  isArchived: boolean;
}

export interface Tag {
  name: string;
  count: number;
}

export type SortOption = "recently-added" | "recently-visited" | "most-visited";

export interface BookmarkInput {
  title: string;
  url: string;
  description: string;
  tags: string[];
}

export interface BookmarkPatch extends Partial<BookmarkInput> {
  isPinned?: boolean;
  isArchived?: boolean;
}
