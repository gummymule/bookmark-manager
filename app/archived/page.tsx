import type { Metadata } from "next";

import { BookmarkList } from "@/components/bookmarks/bookmark-list";

export const metadata: Metadata = {
  title: "Archived · Bookmark Manager",
};

export default function ArchivedPage() {
  return <BookmarkList archived />;
}
