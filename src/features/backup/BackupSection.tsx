import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { chooseFolder } from "@/lib/storage/planFolder";
import { isInsidePlan } from "@/lib/storage/planList";
import { fileManagerName } from "@/lib/platform";
import { revealFile } from "@/lib/tauri/opener";
import { useSettingsStore } from "@/stores/settings";
import { backupAllPlans } from "./backupAll";
import { saveBackup as zipPlan } from "./saveBackup";
import { BusyDialog } from "./BusyDialog";
import { RestoreFromBackup } from "./RestoreFromBackup";
import { LearnMore } from "@/features/help/LearnMore";

/** Backing up, a copy to read, and restoring (docs/backup.md, docs/settings.md). */
export function BackupSection({ planFolder, propertyName, readableCopyPath }: { planFolder: string; propertyName: string; readableCopyPath: string }) {
  const plans = useSettingsStore((state) => state.plans);
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ path: string; files: number } | null>(null);
  const [savedAll, setSavedAll] = useState<{ folder: string; names: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  function clear() {
    setError(null);
    setSaved(null);
    setSavedAll(null);
  }

  async function show(path: string) {
    setError(null);
    const shown = await revealFile(path);
    if (!shown.ok) setError(`Couldn't show it in ${fileManagerName()}: ${shown.message}`);
  }

  async function saveBackup() {
    clear();
    const result = await zipPlan(planFolder, propertyName, setBusy);
    if (result.kind === "error") return setError(result.message);
    if (result.kind === "saved") setSaved({ path: result.path, files: result.files });
  }

  async function saveAll() {
    clear();
    const folder = await chooseFolder("Choose where to save your backups");
    if (!folder.ok) return setError(folder.error.message);
    if (folder.value === null) return;
    if (isInsidePlan(folder.value, plans)) return setError("Save the backups somewhere outside your plans' folders.");

    const result = await backupAllPlans(plans, folder.value, (done, total) => setBusy(`Saving backup ${done} of ${total}…`));
    setBusy(null);
    if (result.saved.length) setSavedAll({ folder: folder.value, names: result.saved });
    const problems = [
      ...result.notFound.map((label) => `${label} wasn't backed up because its folder can't be found.`),
      ...result.failed.map((failure) => `${failure.label} wasn't backed up: ${failure.message}`),
    ];
    if (problems.length) setError(problems.join(" "));
  }

  return (
    <section aria-labelledby="backups-heading" className="flex flex-col gap-6">
      <h2 id="backups-heading" className="heading-2">
        Back up and restore
      </h2>

      <div className="flex flex-col items-start gap-2">
        <h3 className="heading-3">Back up {propertyName}</h3>
        <p className="text-sm text-muted-foreground">
          Saves this plan, with its photos and files, as one zip file for restoring into Groundwork. It isn't made for
          reading. Keep it somewhere other than this computer.
          <LearnMore topic="backups" />
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void saveBackup()} disabled={busy !== null}>
            Save a backup…
          </Button>
          {plans.length > 1 && (
            <Button variant="outline" onClick={() => void saveAll()} disabled={busy !== null}>
              Back up all my plans…
            </Button>
          )}
        </div>
        {saved && (
          <div role="status" className="text-sm text-foreground">
            <p className="break-words">
              Saved and checked, {saved.files} files, at {saved.path}
            </p>
            <Button variant="link" className="h-auto p-0" onClick={() => void show(saved.path)}>
              Show the backup in {fileManagerName()}
            </Button>
          </div>
        )}
        {savedAll && (
          <div role="status" className="text-sm text-foreground">
            <p className="break-words">
              Saved and checked {savedAll.names.length} {savedAll.names.length === 1 ? "backup" : "backups"} in {savedAll.folder}:
            </p>
            <ul className="mt-1 list-disc pl-5">
              {savedAll.names.map((name) => (
                <li key={name} className="break-words">
                  {name}
                </li>
              ))}
            </ul>
            <Button variant="link" className="h-auto p-0" onClick={() => void show(savedAll.folder)}>
              Show in {fileManagerName()}
            </Button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm break-words text-destructive">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col items-start gap-2">
        <h3 className="heading-3">A copy to read or share</h3>
        <p className="text-sm text-muted-foreground">
          Makes a PDF of this plan that anyone can open. You can choose what goes in it on the next page.
        </p>
        <Button asChild variant="outline">
          <Link to={readableCopyPath}>Save a readable copy…</Link>
        </Button>
      </div>

      <div className="flex flex-col items-start gap-2">
        <h3 className="heading-3">Restore</h3>
        <p className="text-sm text-muted-foreground">
          Adds a plan from a backup to your list, in a new folder. Your other plans aren't changed.
        </p>
        <RestoreFromBackup />
      </div>

      <BusyDialog message={busy} />
    </section>
  );
}
