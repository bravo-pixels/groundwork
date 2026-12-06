import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BusyDialog } from "./BusyDialog";
import type { Restore } from "./useRestore";

/** What a restore shows while it runs, and the question once it's done. */
export function RestoreDialogs({ restore }: { restore: Restore }) {
  const { busy, ready, currentFolder, currentLabel, stay, openNow } = restore;

  return (
    <>
      <BusyDialog message={busy ? "Restoring your backup…" : null} />

      <Dialog open={ready !== null} onOpenChange={(open) => !open && stay()}>
        {ready && (
          <DialogContent className="max-w-md">
            <DialogTitle>Open this plan?</DialogTitle>
            <DialogDescription>
              {ready.propertyNames.join(", ")}, {ready.files} files.
            </DialogDescription>
            <p className="text-sm break-words text-foreground">
              It's on your list of plans now, in {ready.folder}.
              {currentFolder && ` ${currentLabel} isn't changed, and you can come back to it any time.`}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={stay}>
                Stay in {currentLabel}
              </Button>
              <Button onClick={() => void openNow()}>Open it now</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
