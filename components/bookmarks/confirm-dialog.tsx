"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type ConfirmAction = "archive" | "delete";

const COPY: Record<
  ConfirmAction,
  { title: string; description: (title: string) => string; confirm: string }
> = {
  archive: {
    title: "Archive bookmark",
    description: (title) =>
      `"${title}" will move to Archived. You can restore it any time.`,
    confirm: "Archive",
  },
  delete: {
    title: "Delete bookmark",
    description: (title) =>
      `"${title}" will be deleted permanently. This can't be undone.`,
    confirm: "Delete permanently",
  },
};

interface ConfirmDialogProps {
  action: ConfirmAction;
  bookmarkTitle?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDialog({
  action,
  bookmarkTitle = "This bookmark",
  open,
  onOpenChange,
  onConfirm,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false);
  const copy = COPY[action];

  async function handleConfirm() {
    setPending(true);
    try {
      await onConfirm();
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">{copy.title}</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {copy.description(bookmarkTitle)}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <DialogClose render={<Button variant="outline" size="lg" className="px-4" />}>
            Cancel
          </DialogClose>
          <Button
            size="lg"
            className={
              action === "delete"
                ? "bg-destructive px-4 text-white hover:bg-destructive/85"
                : "px-4"
            }
            onClick={handleConfirm}
            disabled={pending}
          >
            {pending ? "Working…" : copy.confirm}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
