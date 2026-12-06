import { UPDATE_PLAN_TO_CHANGE, UPDATE_TO_CHANGE } from "@/lib/storage/ReadOnlyAdapter";
import { useUnsavedChanges } from "./useUnsavedChanges";

/**
 * The quiet one-line status next to a form's save button: unsaved changes,
 * saved, or what went wrong. Shared by every plan-section form. Unsaved
 * changes also make leaving the page ask first (`useUnsavedChanges`).
 */
export function SaveStatus({
  isDirty,
  status,
  error,
  fallbackError,
}: {
  isDirty: boolean;
  status: "idle" | "saving" | "saved" | "error";
  /** The storage error's message, if there is one. */
  error?: string;
  /** Shown when the error has no message of its own, e.g. "Couldn't save your property." */
  fallbackError: string;
}) {
  useUnsavedChanges(isDirty);
  if (status === "error") {
    return (
      <p role="alert" className="text-sm text-destructive">
        {error ?? fallbackError}
        {error?.endsWith(UPDATE_TO_CHANGE) || error?.endsWith(UPDATE_PLAN_TO_CHANGE) ? "" : " Try again."}
      </p>
    );
  }
  if (isDirty) {
    return <p className="text-sm text-muted-foreground">Unsaved changes.</p>;
  }
  if (status === "saved") {
    return <p className="text-sm text-muted-foreground">Saved.</p>;
  }
  return null;
}
