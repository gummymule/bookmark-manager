"use client";

import { MenuIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react";

import { useBookmarks } from "@/components/bookmarks/bookmarks-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { query, setQuery, openCreate } = useBookmarks();

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-card/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:px-6 lg:px-8">
      <Button
        variant="outline"
        size="icon-lg"
        className="rounded-lg lg:hidden"
        onClick={onOpenMenu}
        aria-label="Open navigation"
      >
        <MenuIcon />
      </Button>

      <div role="search" className="relative max-w-md flex-1">
        <label htmlFor="bookmark-search" className="sr-only">
          Search bookmarks by title
        </label>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="bookmark-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && setQuery("")}
          placeholder="Search by title..."
          className="h-10 bg-card pr-9 pl-9 text-sm [&::-webkit-search-cancel-button]:hidden"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label="Clear search"
          >
            <XIcon className="size-4" />
          </button>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Button size="lg" className="h-10 gap-1.5 px-3 sm:px-4" onClick={openCreate}>
          <PlusIcon />
          <span className="sr-only sm:not-sr-only">Add bookmark</span>
        </Button>
        <ThemeToggle />
      </div>
    </header>
  );
}
