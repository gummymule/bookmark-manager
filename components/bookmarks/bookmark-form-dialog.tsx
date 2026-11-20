"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, type BookmarkInput } from "@/lib/api";
import { parseTagInput } from "@/lib/tags";
import { cn } from "@/lib/utils";
import type { Bookmark } from "@/types/bookmark";

const DESCRIPTION_LIMIT = 280;
const TITLE_LIMIT = 100;

type FieldName = keyof BookmarkInput;
type FieldErrors = Partial<Record<FieldName, string>>;

function isValidUrl(value: string): boolean {
  const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withProtocol);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname.includes(".") || url.hostname === "localhost")
    );
  } catch {
    return false;
  }
}

function validate(values: Record<FieldName, string>): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.title.trim()) errors.title = "Title is required";
  else if (values.title.trim().length > TITLE_LIMIT)
    errors.title = `Title must be ${TITLE_LIMIT} characters or fewer`;
  if (!values.description.trim()) errors.description = "Description is required";
  else if (values.description.trim().length > DESCRIPTION_LIMIT)
    errors.description = `Description must be ${DESCRIPTION_LIMIT} characters or fewer`;
  if (!values.url.trim()) errors.url = "Website URL is required";
  else if (!isValidUrl(values.url.trim())) errors.url = "Please enter a valid URL";
  if (parseTagInput(values.tags).length === 0) errors.tags = "Add at least one tag";
  return errors;
}

interface BookmarkFormDialogProps {
  open: boolean;
  bookmark?: Bookmark;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: BookmarkInput) => Promise<void>;
}

export function BookmarkFormDialog({
  open,
  bookmark,
  onOpenChange,
  onSubmit,
}: BookmarkFormDialogProps) {
  const isEdit = Boolean(bookmark);
  const formId = useId();

  const [values, setValues] = useState<Record<FieldName, string>>({
    title: bookmark?.title ?? "",
    description: bookmark?.description ?? "",
    url: bookmark?.url ?? "",
    tags: bookmark?.tags.join(", ") ?? "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(`${formId}-${first}`)?.focus();
      return;
    }

    setPending(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description.trim(),
        url: values.url.trim(),
        tags: parseTagInput(values.tags),
      });
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        setErrors(error.fields as FieldErrors);
      } else {
        setFormError(
          error instanceof Error ? error.message : "Something went wrong. Please try again.",
        );
      }
    } finally {
      setPending(false);
    }
  }

  const descriptionLength = values.description.length;

  const field = (
    name: FieldName,
    label: string,
    control: React.ReactElement<{ id?: string }>,
    hint?: React.ReactNode,
  ) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`${formId}-${name}`} className="text-sm font-semibold">
        {label} <span className="text-destructive">*</span>
      </Label>
      {control}
      <div className="flex min-h-4 items-start justify-between gap-3 text-xs">
        <p id={`${formId}-${name}-error`} className="text-destructive" role="alert">
          {errors[name]}
        </p>
        {hint}
      </div>
    </div>
  );

  const errorProps = (name: FieldName) => ({
    id: `${formId}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${formId}-${name}-error` : undefined,
    disabled: pending,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto p-6 sm:max-w-xl sm:p-8">
        <DialogHeader className="gap-2">
          <DialogTitle className="text-2xl font-bold">
            {isEdit ? "Edit bookmark" : "Add a bookmark"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update your saved link details: change the title, description, URL, or tags anytime."
              : "Save a link with details to keep your collection organized."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="grid gap-3">
          {field(
            "title",
            "Title",
            <Input
              {...errorProps("title")}
              value={values.title}
              onChange={(event) => update("title", event.target.value)}
              maxLength={TITLE_LIMIT + 20}
              className="h-11 px-3"
              autoFocus
            />,
          )}
          {field(
            "description",
            "Description",
            <Textarea
              {...errorProps("description")}
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              rows={4}
              className="min-h-28 resize-none px-3 py-2.5"
            />,
            <span
              className={cn(
                "ml-auto shrink-0 tabular-nums text-muted-foreground",
                descriptionLength > DESCRIPTION_LIMIT && "font-semibold text-destructive",
              )}
            >
              {descriptionLength}/{DESCRIPTION_LIMIT}
            </span>,
          )}
          {field(
            "url",
            "Website URL",
            <Input
              {...errorProps("url")}
              type="url"
              inputMode="url"
              placeholder="https://example.com"
              value={values.url}
              onChange={(event) => update("url", event.target.value)}
              className="h-11 px-3"
            />,
          )}
          {field(
            "tags",
            "Tags",
            <Input
              {...errorProps("tags")}
              placeholder="e.g. Design, Learning, Tools"
              value={values.tags}
              onChange={(event) => update("tags", event.target.value)}
              className="h-11 px-3"
            />,
            <span className="ml-auto shrink-0 text-muted-foreground">
              Separate tags with commas
            </span>,
          )}

          {formError && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          )}

          <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <DialogClose
              render={<Button type="button" variant="outline" size="lg" className="h-11 px-4" />}
            >
              Cancel
            </DialogClose>
            <Button type="submit" size="lg" className="h-11 px-4" disabled={pending}>
              {pending ? "Saving…" : isEdit ? "Save bookmark" : "Add bookmark"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
