"use client";

import { ArchiveIcon, BookmarkIcon, HouseIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useBookmarks } from "@/components/bookmarks/bookmarks-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { getTagCounts } from "@/lib/tags";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home", icon: HouseIcon },
  { href: "/archived", label: "Archived", icon: ArchiveIcon },
];

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <BookmarkIcon className="size-4 fill-current" />
      </span>
      <span className="text-lg font-extrabold tracking-tight text-foreground">
        Bookmark Manager
      </span>
    </Link>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const archived = pathname.startsWith("/archived");
  const { bookmarks, selectedTags, toggleTag, resetTags } = useBookmarks();
  const tags = getTagCounts(bookmarks, { archived });

  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden">
      <div className="px-5 pt-5">
        <Logo />
      </div>

      <nav aria-label="Main" className="px-3">
        <ul className="grid gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? !archived : archived;
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex min-h-0 flex-1 flex-col gap-2 px-3 pb-4">
        <div className="flex items-center justify-between px-3">
          <h2 className="text-xs font-bold tracking-wide text-subtle-foreground uppercase">
            Tags
          </h2>
          {selectedTags.length > 0 && (
            <button
              type="button"
              onClick={resetTags}
              className="rounded-md px-1.5 py-0.5 text-xs font-semibold text-sidebar-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Reset
            </button>
          )}
        </div>

        {tags.length === 0 ? (
          <p className="px-3 text-sm text-muted-foreground">No tags yet.</p>
        ) : (
          <ul className="-mx-1 grid gap-0.5 overflow-y-auto px-1" aria-label="Filter by tag">
            {tags.map((tag) => {
              const checked = selectedTags.includes(tag.name);
              return (
                <li key={tag.name}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors hover:bg-sidebar-accent/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                      checked ? "text-sidebar-accent-foreground" : "text-sidebar-foreground",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleTag(tag.name)}
                    />
                    <span className="flex-1 truncate">{tag.name}</span>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs tabular-nums text-secondary-foreground">
                      {tag.count}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        {/* Tags still selected but absent from this view (e.g. after archiving). */}
        {selectedTags.some((tag) => !tags.find((t) => t.name === tag)) && (
          <p className="px-3 text-xs text-muted-foreground">
            Some selected tags aren&apos;t used in this view.{" "}
            <button type="button" className="font-semibold underline" onClick={resetTags}>
              Reset
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
