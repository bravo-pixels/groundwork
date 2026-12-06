import { useEffect } from "react";
import { useBlocker } from "react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { closeWindow, onWindowCloseRequested } from "@/lib/tauri/windowClose";
import { useUiStore } from "@/stores/ui";
import { leavesWithoutAsking } from "./useUnsavedChanges";

/**
 * Asks before leaving a page, closing the window or quitting (⌘Q) while a form on it has
 * unsaved changes (docs/audit-2026-11.md, A-02). Mounted once, in AppShell;
 * forms report their changes with `useUnsavedChanges`.
 */
export function UnsavedChangesGuard() {
  const hasUnsaved = useUiStore((state) => state.unsavedForms.length > 0);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsaved && currentLocation.pathname !== nextLocation.pathname && !leavesWithoutAsking(nextLocation.state),
  );
  const closing = useUiStore((state) => state.asksToQuit);
  const setClosing = useUiStore((state) => state.setAsksToQuit);

  useEffect(
    () =>
      onWindowCloseRequested(
        () => useUiStore.getState().unsavedForms.length > 0,
        () => useUiStore.getState().setAsksToQuit(true),
      ),
    [],
  );

  const asking = blocker.state === "blocked" || closing;

  function stay() {
    if (blocker.state === "blocked") blocker.reset();
    setClosing(false);
  }

  function leave() {
    if (closing) {
      void closeWindow();
      return;
    }
    if (blocker.state === "blocked") blocker.proceed();
  }

  return (
    <Dialog open={asking} onOpenChange={(open) => !open && stay()}>
      <DialogContent className="max-w-md">
        <DialogTitle>Leave without saving?</DialogTitle>
        <DialogDescription>
          You have changes on this page that aren't saved. If you {closing ? "close Groundwork" : "leave"} now, they'll be lost.
        </DialogDescription>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={leave}>
            {closing ? "Close without saving" : "Leave without saving"}
          </Button>
          <Button onClick={stay} autoFocus>
            Stay on this page
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
