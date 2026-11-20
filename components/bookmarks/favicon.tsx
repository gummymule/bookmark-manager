"use client";

import { useState } from "react";

import { faviconUrl } from "@/lib/bookmarks";
import type { Bookmark } from "@/types/bookmark";

/** Site favicon on its tinted tile, falling back to the first letter of the title. */
export function Favicon({ bookmark }: { bookmark: Bookmark }) {
  const [failed, setFailed] = useState(false);
  const src = bookmark.iconUrl ?? faviconUrl(bookmark.domain);

  return (
    <span
      className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-black/5"
      style={{ backgroundColor: bookmark.iconBg }}
      aria-hidden="true"
    >
      {failed ? (
        <span className="text-lg font-bold text-[#051513]">
          {bookmark.title.charAt(0).toUpperCase()}
        </span>
      ) : (
        // A plain <img> keeps arbitrary favicon hosts out of next/image config.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={28}
          height={28}
          loading="lazy"
          className="size-7 object-contain"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
