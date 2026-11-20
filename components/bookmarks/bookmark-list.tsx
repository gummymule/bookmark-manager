"use client";

import { ArrowUpDownIcon, BookmarkXIcon, RefreshCwIcon, ServerOffIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { selectBookmarks, SORT_LABELS, type SortOption } from "@/lib/bookmarks";

import { BookmarkCard } from "./bookmark-card";
import { useBookmarks } from "./bookmarks-provider";

export function BookmarkList({ archived }: { archived: boolean }) {
  const {
    bookmarks,
    loadState,
    reload,
    query,
    setQuery,
    selectedTags,
    resetTags,
    sort,
    setSort,
    openCreate,
  } = useBookmarks();

  const visible = selectBookmarks(bookmarks, {
    archived,
    query,
    tags: selectedTags,
    sort,
  });
  const isFiltered = query.trim() !== "" || selectedTags.length > 0;

  const heading = query.trim()
    ? `Results for: "${query.trim()}"`
    : archived
      ? "Archived bookmarks"
      : "All bookmarks";

  return (
    <section aria-labelledby="list-heading" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 id="list-heading" className="truncate text-2xl font-bold">
            {heading}
          </h1>
          {selectedTags.length > 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              Tagged {selectedTags.join(" + ")}
            </p>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="lg" className="h-10 gap-2 bg-card px-3" />}
          >
            <ArrowUpDownIcon /> Sort by
            <span className="sr-only">: {SORT_LABELS[sort]}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 p-1.5">
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={(value) => setSort(value as SortOption)}
            >
              {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
                <DropdownMenuRadioItem
                  key={option}
                  value={option}
                  className="py-2 text-sm font-semibold"
                >
                  {SORT_LABELS[option]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {loadState.status === "loading" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading bookmarks">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-64 animate-pulse rounded-xl border bg-card" />
          ))}
        </div>
      )}

      {loadState.status === "error" && (
        <EmptyState
          icon={<ServerOffIcon />}
          title="Couldn't load your bookmarks"
          description={loadState.message}
          action={
            <Button size="lg" className="h-10 gap-2 px-4" onClick={reload}>
              <RefreshCwIcon /> Try again
            </Button>
          }
        />
      )}

      {loadState.status === "ready" &&
        (visible.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((bookmark) => (
              <BookmarkCard key={bookmark.id} bookmark={bookmark} />
            ))}
          </div>
        ) : isFiltered ? (
          <EmptyState
            icon={<BookmarkXIcon />}
            title="No bookmarks match"
            description="Try a different search, or clear the selected tags."
            action={
              <Button
                variant="outline"
                size="lg"
                className="h-10 bg-card px-4"
                onClick={() => {
                  setQuery("");
                  resetTags();
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : archived ? (
          <EmptyState
            icon={<BookmarkXIcon />}
            title="No archived bookmarks"
            description="Bookmarks you archive will show up here. You can restore them any time."
          />
        ) : (
          <EmptyState
            icon={<BookmarkXIcon />}
            title="No bookmarks yet"
            description="Save your first link to start building your collection."
            action={
              <Button size="lg" className="h-10 px-4" onClick={openCreate}>
                Add bookmark
              </Button>
            }
          />
        ))}
    </section>
  );
}

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground [&_svg]:size-6">
        {icon}
      </span>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
