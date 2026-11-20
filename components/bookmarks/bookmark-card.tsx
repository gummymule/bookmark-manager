"use client";

import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CalendarIcon,
  ClockIcon,
  CopyIcon,
  EllipsisVerticalIcon,
  EyeIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  SquareArrowOutUpRightIcon,
  Trash2Icon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatShortDate } from "@/lib/bookmarks";
import type { Bookmark } from "@/types/bookmark";

import { useBookmarks } from "./bookmarks-provider";
import { Favicon } from "./favicon";

const itemClass = "gap-2.5 px-2.5 py-2 text-sm font-semibold";

export function BookmarkCard({ bookmark }: { bookmark: Bookmark }) {
  const { visit, copyUrl, togglePin, unarchive, openEdit, requestConfirm } =
    useBookmarks();

  return (
    <article className="flex flex-col rounded-xl border bg-card text-card-foreground shadow-[0_2px_4px_rgba(21,21,21,0.04)] transition-shadow hover:shadow-md">
      <div className="flex flex-1 flex-col gap-4 p-4">
        <header className="flex items-start gap-3">
          <Favicon bookmark={bookmark} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg leading-tight font-bold">
              <a
                href={bookmark.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => {
                  event.preventDefault();
                  visit(bookmark);
                }}
                className="rounded-sm hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {bookmark.title}
              </a>
            </h3>
            <p className="mt-1 truncate text-xs text-muted-foreground">{bookmark.domain}</p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0 rounded-lg"
                  aria-label={`Actions for ${bookmark.title}`}
                />
              }
            >
              <EllipsisVerticalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 p-1.5">
              <DropdownMenuItem className={itemClass} onClick={() => visit(bookmark)}>
                <SquareArrowOutUpRightIcon /> Visit
              </DropdownMenuItem>
              <DropdownMenuItem className={itemClass} onClick={() => copyUrl(bookmark)}>
                <CopyIcon /> Copy URL
              </DropdownMenuItem>
              {bookmark.isArchived ? (
                <>
                  <DropdownMenuItem className={itemClass} onClick={() => unarchive(bookmark)}>
                    <ArchiveRestoreIcon /> Unarchive
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    className={itemClass}
                    onClick={() => requestConfirm("delete", bookmark)}
                  >
                    <Trash2Icon /> Delete permanently
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem className={itemClass} onClick={() => togglePin(bookmark)}>
                    {bookmark.isPinned ? <PinOffIcon /> : <PinIcon />}
                    {bookmark.isPinned ? "Unpin" : "Pin"}
                  </DropdownMenuItem>
                  <DropdownMenuItem className={itemClass} onClick={() => openEdit(bookmark)}>
                    <PencilIcon /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className={itemClass}
                    onClick={() => requestConfirm("archive", bookmark)}
                  >
                    <ArchiveIcon /> Archive
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <hr className="border-border" />

        <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
          {bookmark.description}
        </p>

        <ul className="mt-auto flex flex-wrap gap-2" aria-label="Tags">
          {bookmark.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground"
            >
              {tag}
            </li>
          ))}
        </ul>
      </div>

      <footer className="flex items-center gap-4 border-t px-4 py-3 text-xs font-medium text-muted-foreground">
        <dl className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1">
          <div className="flex items-center gap-1.5" title="Views">
            <dt>
              <EyeIcon className="size-3.5" />
              <span className="sr-only">Views</span>
            </dt>
            <dd className="tabular-nums">{bookmark.viewCount}</dd>
          </div>
          <div className="flex items-center gap-1.5" title="Last visited">
            <dt>
              <ClockIcon className="size-3.5" />
              <span className="sr-only">Last visited</span>
            </dt>
            <dd>{formatShortDate(bookmark.lastVisitedAt)}</dd>
          </div>
          <div className="flex items-center gap-1.5" title="Date added">
            <dt>
              <CalendarIcon className="size-3.5" />
              <span className="sr-only">Date added</span>
            </dt>
            <dd>{formatShortDate(bookmark.createdAt)}</dd>
          </div>
        </dl>
        {bookmark.isPinned && (
          <PinIcon className="size-4 fill-current text-foreground" aria-label="Pinned" />
        )}
        {bookmark.isArchived && (
          <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
            Archived
          </span>
        )}
      </footer>
    </article>
  );
}
