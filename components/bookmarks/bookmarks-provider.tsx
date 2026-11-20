"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useToast } from "@/components/toast-provider";
import { api, ApiError, type BookmarkInput } from "@/lib/api";
import type { SortOption } from "@/lib/bookmarks";
import type { Bookmark } from "@/types/bookmark";

import { BookmarkFormDialog } from "./bookmark-form-dialog";
import { ConfirmDialog, type ConfirmAction } from "./confirm-dialog";

type LoadState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; message: string };

interface BookmarksContextValue {
  bookmarks: Bookmark[];
  loadState: LoadState;
  reload: () => void;

  query: string;
  setQuery: (query: string) => void;
  selectedTags: string[];
  toggleTag: (tag: string) => void;
  resetTags: () => void;
  sort: SortOption;
  setSort: (sort: SortOption) => void;

  openCreate: () => void;
  openEdit: (bookmark: Bookmark) => void;
  requestConfirm: (action: ConfirmAction, bookmark: Bookmark) => void;

  visit: (bookmark: Bookmark) => void;
  copyUrl: (bookmark: Bookmark) => Promise<void>;
  togglePin: (bookmark: Bookmark) => Promise<void>;
  unarchive: (bookmark: Bookmark) => Promise<void>;
}

const BookmarksContext = createContext<BookmarksContextValue | null>(null);

// The target stays set while a dialog animates closed, so its content doesn't blank out.
type FormTarget = ({ mode: "create" } | { mode: "edit"; bookmark: Bookmark }) & {
  session: number;
};
type ConfirmTarget = { action: ConfirmAction; bookmark: Bookmark };

export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();

  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sort, setSort] = useState<SortOption>("recently-added");

  const [form, setForm] = useState<FormTarget | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .list()
      .then((list) => {
        if (cancelled) return;
        setBookmarks(list);
        setLoadState({ status: "ready" });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadState({
          status: "error",
          message: error instanceof Error ? error.message : "Failed to load bookmarks",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => {
    setLoadState({ status: "loading" });
    setReloadKey((key) => key + 1);
  }, []);

  const replace = useCallback((updated: Bookmark) => {
    setBookmarks((current) =>
      current.map((bookmark) => (bookmark.id === updated.id ? updated : bookmark)),
    );
  }, []);

  const reportError = useCallback(
    (error: unknown, fallback: string) => {
      toast(error instanceof ApiError ? error.message : fallback, "error");
    },
    [toast],
  );

  const toggleTag = useCallback((tag: string) => {
    setSelectedTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    );
  }, []);
  const resetTags = useCallback(() => setSelectedTags([]), []);

  const visit = useCallback(
    (bookmark: Bookmark) => {
      // Open synchronously inside the click so popup blockers allow it.
      window.open(bookmark.url, "_blank", "noopener,noreferrer");
      api.visit(bookmark.id).then(replace, () => {
        // Visit tracking is best effort; the site has already opened.
      });
    },
    [replace],
  );

  const copyUrl = useCallback(
    async (bookmark: Bookmark) => {
      try {
        await navigator.clipboard.writeText(bookmark.url);
        toast("Link copied to clipboard.");
      } catch {
        toast("Couldn't copy the link. Your browser blocked clipboard access.", "error");
      }
    },
    [toast],
  );

  const togglePin = useCallback(
    async (bookmark: Bookmark) => {
      try {
        replace(await api.update(bookmark.id, { isPinned: !bookmark.isPinned }));
        toast(bookmark.isPinned ? "Bookmark unpinned." : "Bookmark pinned to top.");
      } catch (error) {
        reportError(error, "Couldn't update the bookmark.");
      }
    },
    [replace, reportError, toast],
  );

  const unarchive = useCallback(
    async (bookmark: Bookmark) => {
      try {
        replace(await api.update(bookmark.id, { isArchived: false }));
        toast("Bookmark restored.");
      } catch (error) {
        reportError(error, "Couldn't restore the bookmark.");
      }
    },
    [replace, reportError, toast],
  );

  const submitForm = useCallback(
    async (input: BookmarkInput) => {
      if (!form) return;
      if (form.mode === "create") {
        const created = await api.create(input);
        setBookmarks((current) => [created, ...current]);
        toast("Bookmark added successfully.");
      } else {
        replace(await api.update(form.bookmark.id, input));
        toast("Changes saved.");
      }
      setFormOpen(false);
    },
    [form, replace, toast],
  );

  const runConfirm = useCallback(async () => {
    if (!confirm) return;
    const { action, bookmark } = confirm;
    try {
      if (action === "archive") {
        replace(await api.update(bookmark.id, { isArchived: true }));
        toast("Bookmark archived.");
      } else {
        await api.remove(bookmark.id);
        setBookmarks((current) => current.filter((b) => b.id !== bookmark.id));
        toast("Bookmark deleted permanently.");
      }
      setConfirmOpen(false);
    } catch (error) {
      reportError(error, "Something went wrong. Please try again.");
    }
  }, [confirm, replace, reportError, toast]);

  const value = useMemo<BookmarksContextValue>(
    () => ({
      bookmarks,
      loadState,
      reload,
      query,
      setQuery,
      selectedTags,
      toggleTag,
      resetTags,
      sort,
      setSort,
      openCreate: () => {
        setForm((current) => ({ mode: "create", session: (current?.session ?? 0) + 1 }));
        setFormOpen(true);
      },
      openEdit: (bookmark) => {
        setForm((current) => ({
          mode: "edit",
          bookmark,
          session: (current?.session ?? 0) + 1,
        }));
        setFormOpen(true);
      },
      requestConfirm: (action, bookmark) => {
        setConfirm({ action, bookmark });
        setConfirmOpen(true);
      },
      visit,
      copyUrl,
      togglePin,
      unarchive,
    }),
    [
      bookmarks,
      loadState,
      reload,
      query,
      selectedTags,
      toggleTag,
      resetTags,
      sort,
      visit,
      copyUrl,
      togglePin,
      unarchive,
    ],
  );

  return (
    <BookmarksContext.Provider value={value}>
      {children}
      <BookmarkFormDialog
        key={form?.session ?? 0}
        open={formOpen}
        bookmark={form?.mode === "edit" ? form.bookmark : undefined}
        onOpenChange={setFormOpen}
        onSubmit={submitForm}
      />
      <ConfirmDialog
        action={confirm?.action ?? "archive"}
        bookmarkTitle={confirm?.bookmark.title}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={runConfirm}
      />
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const context = useContext(BookmarksContext);
  if (!context) throw new Error("useBookmarks must be used inside <BookmarksProvider>");
  return context;
}
