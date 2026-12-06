import { useEffect, useId } from "react";
import { useUiStore } from "@/stores/ui";

/**
 * Navigation options for leaving a page once what's on it is gone (deleted),
 * when its form's unsaved changes no longer mean anything:
 * `navigate("/actions", LEAVE_WITHOUT_ASKING)`.
 */
export const LEAVE_WITHOUT_ASKING = { state: { leaveWithoutAsking: true } } as const;

/** Whether a navigation was made with `LEAVE_WITHOUT_ASKING`. */
export function leavesWithoutAsking(state: unknown): boolean {
  return typeof state === "object" && state !== null && "leaveWithoutAsking" in state;
}

/**
 * Tells the app this form has changes that aren't saved yet, so leaving the
 * page or closing the window asks first (`UnsavedChangesGuard`;
 * docs/audit-2026-11.md, A-02). `SaveStatus` calls it for every form that
 * shows one; a form without one calls it itself.
 */
export function useUnsavedChanges(isDirty: boolean): void {
  const id = useId();
  const setUnsaved = useUiStore((state) => state.setUnsaved);
  useEffect(() => {
    setUnsaved(id, isDirty);
    return () => setUnsaved(id, false);
  }, [id, isDirty, setUnsaved]);
}
