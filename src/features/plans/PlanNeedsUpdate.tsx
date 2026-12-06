import { useState } from "react";
import { BusyDialog } from "@/features/backup/BusyDialog";
import { saveBackup } from "@/features/backup/saveBackup";
import { LearnMore } from "@/features/help/LearnMore";
import { Button } from "@/components/ui/button";
import type { StorageError } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { useSettingsStore } from "@/stores/settings";

interface PlanNeedsUpdateProps {
  /** Applies the pending migrations with the writable adapter (RequirePlanFolder). */
  updatePlan: () => Promise<{ ok: true } | { ok: false; error: StorageError }>;
}

/**
 * The note at the top of every page while some of the plan's files are in an
 * older shape: what updating changes, in plain words, naming the items it
 * touches, with a backup offered first (docs/migrations.md).
 */
export function PlanNeedsUpdate({ updatePlan }: PlanNeedsUpdateProps) {
  const pending = usePlanStore((state) => state.pendingMigrations);
  const propertyName = usePlanStore((state) => state.property?.name) ?? "plan";
  const planFolder = useSettingsStore((state) => state.planFolderPath);
  const [busy, setBusy] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [backedUp, setBackedUp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (pending.length === 0) return null;

  async function backUp() {
    if (!planFolder) return;
    setError(null);
    const result = await saveBackup(planFolder, propertyName, setBusy);
    if (result.kind === "error") setError(result.message);
    if (result.kind === "saved") setBackedUp(result.path);
  }

  async function update() {
    setError(null);
    setUpdating(true);
    const result = await updatePlan();
    setUpdating(false);
    if (!result.ok) setError(`Couldn't update the plan: ${result.error.message}`);
  }

  return (
    <section
      aria-labelledby="plan-needs-update-heading"
      className="mb-6 flex flex-col gap-3 rounded-md border border-border bg-muted px-4 py-3 text-sm text-foreground"
    >
      <h2 id="plan-needs-update-heading" className="font-medium">
        This plan needs a small update.
      </h2>
      <p>
        This version of Groundwork stores a few things differently. Until you update the plan, you can read it but not
        change it.
        <LearnMore topic="newer-version" />
      </p>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {pending.map((item) => (
          <li key={`${item.migrationId}:${item.path}`}>
            {item.change.summary}
            {item.change.items.length > 0 && (
              <ul className="mt-1 list-[circle] pl-5 text-muted-foreground">
                {item.change.items.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void backUp()} disabled={busy !== null || updating || !planFolder}>
          Save a backup first…
        </Button>
        <Button onClick={() => void update()} disabled={busy !== null || updating}>
          {updating ? "Updating…" : "Update the plan"}
        </Button>
      </div>
      {backedUp && (
        <p role="status" className="break-words">
          Backup saved and checked at {backedUp}
        </p>
      )}
      {error && (
        <p role="alert" className="break-words text-destructive">
          {error}
        </p>
      )}
      <BusyDialog message={busy} />
    </section>
  );
}
