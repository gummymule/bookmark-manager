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