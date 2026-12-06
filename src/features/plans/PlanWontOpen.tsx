import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RestoreFromBackup } from "@/features/backup/RestoreFromBackup";
import type { StorageError } from "@/lib/storage/StorageAdapter";
import { fileManagerName } from "@/lib/platform";
import { joinPath, revealFile } from "@/lib/tauri/opener";
import { PlansSection } from "./PlansSection";
import { planFileLabel } from "./planFileLabel";

/** Why the file couldn't be read, in plain words. */
function reason(error: StorageError): string {
  switch (error.code) {
    case "invalid-json":
      return "The file is damaged or only partly there. This can happen while a sync service such as iCloud or Dropbox is still copying it.";
    case "schema-validation":
      return "The file has something in it Groundwork doesn't expect. It may have been changed by hand, or saved by a newer version of Groundwork.";
    case "not-found":
      return "The file can't be found.";
    case "io-error":
      return "Groundwork wasn't allowed to read it, or the disk didn't answer.";
  }
}

/**
 * Shown instead of the plan when one of its files can't be read
 * (docs/audit-2026-11.md, A-01). Says which part of the plan, changes
 * nothing, and offers every way out: try again, look at the file, open
 * another plan, or restore a backup.
 */
export function PlanWontOpen({
  error,
  planFolder,
  onRetry,
}: {
  error: StorageError | null;
  planFolder: string;
  onRetry: () => void;
}) {
  const [revealError, setRevealError] = useState<string | null>(null);
  const what = error?.path ? planFileLabel(error.path) : "part of this plan";

  async function showFile() {
    if (!error?.path) return;
    setRevealError(null);
    const shown = await revealFile(await joinPath(planFolder, error.path));
    if (!shown.ok) setRevealError(`Couldn't show it in ${fileManagerName()}: ${shown.message}`);
  }

  return (
    <main className="min-h-screen bg-background px-4 py-16">
      <div className="mx-auto flex max-w-xl flex-col gap-10">
        <section role="alert" className="flex flex-col items-start gap-3">
          <h1 className="heading-1">This plan won't open</h1>
          <p className="text-sm text-foreground">
            Groundwork couldn't read {what}. {error ? reason(error) : ""}
          </p>
          <p className="text-sm text-muted-foreground">
            Nothing has been changed. The rest of your plan's files are as they were.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={onRetry}>Try again</Button>
            {error?.path && (
              <Button variant="outline" onClick={() => void showFile()}>
                Show the file in {fileManagerName()}
              </Button>
            )}
          </div>
          {revealError && <p className="text-sm break-words text-destructive">{revealError}</p>}
          {error && (
            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer">Details</summary>
              <p className="mt-1 break-words">{error.message}</p>
            </details>
          )}
        </section>

        <PlansSection />

        <section aria-labelledby="restore-heading" className="flex flex-col items-start gap-2">
          <h2 id="restore-heading" className="heading-2">
            Restore from a backup
          </h2>
          <p className="text-sm text-muted-foreground">
            A backup is restored into a new folder and added to your plans. This plan's folder is left alone.
          </p>
          <RestoreFromBackup />
        </section>
      </div>
    </main>
  );
}
