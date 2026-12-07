import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { backupAllPlans } from "@/features/backup/backupAll";
import { LearnMore } from "@/features/help/LearnMore";
import { chooseFolder } from "@/lib/storage/planFolder";
import { isInsidePlan } from "@/lib/storage/planList";
import { openExternal } from "@/lib/tauri/opener";
import { CAN_CHECK_FOR_UPDATES } from "@/lib/tauri/updater";
import { APP_VERSION, SOURCE_URL } from "@/lib/version";
import { useSettingsStore } from "@/stores/settings";
import { useUpdatesStore } from "@/stores/updates";

const RELEASES_URL = `${SOURCE_URL}/releases/latest`;

/** Checking for a newer Groundwork and installing it (docs/updates.md). */
export function UpdatesSection() {
  const { checksOnOpen, status, update, percent, error, setChecksOnOpen, check, install } = useUpdatesStore();
  const plans = useSettingsStore((state) => state.plans);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (!CAN_CHECK_FOR_UPDATES) return null;

  async function backUpThenInstall() {
    setProblem(null);
    const folder = await chooseFolder("Choose where to save your backups");
    if (!folder.ok) return setProblem(folder.error.message);
    if (folder.value === null) return;
    if (isInsidePlan(folder.value, plans)) return setProblem("Save the backups somewhere outside your plans' folders.");
    setBusy("Saving your backup…");
    const result = await backupAllPlans(plans, folder.value, (done, total) => setBusy(`Saving backup ${done} of ${total}…`));
    setBusy(null);
    const problems = [
      ...result.notFound.map((label) => `${label} wasn't backed up because its folder can't be found.`),
      ...result.failed.map((failure) => `${failure.label} wasn't backed up: ${failure.message}`),
    ];
    if (problems.length) return setProblem(`${problems.join(" ")} Nothing has been installed.`);
    startInstall();
  }

  function startInstall() {
    setAsking(false);
    void install();
  }

  function openReleases() {
    setProblem(null);
    void openExternal(RELEASES_URL).then((opened) => !opened.ok && setProblem(`Couldn't open the page: ${opened.message}`));
  }

  const installing = status === "installing";

  return (
    <section id="updates" aria-labelledby="updates-heading" className="flex flex-col items-start gap-3">
      <h2 id="updates-heading" className="heading-2">
        Updates
      </h2>
      <p className="text-sm text-muted-foreground">
        Looking for a new version contacts GitHub, where Groundwork is published. Nothing from your plan is sent.
        <LearnMore topic="updates" />
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={checksOnOpen}
          onChange={(event) => setChecksOnOpen(event.target.checked)}
          className="size-4 accent-primary"
        />
        Check for a new version when Groundwork opens
      </label>

      {update ? (
        <>
          <p role="status" className="text-sm text-foreground">
            Version {update.version} is available. You have {APP_VERSION}.
          </p>
          <div className="flex flex-wrap gap-2">
            {update.install ? (
              <Button disabled={installing} onClick={() => setAsking(true)}>
                Install and restart…
              </Button>
            ) : (
              <Button onClick={openReleases}>Go to the download page</Button>
            )}
            {update.install && (
              <Button variant="outline" onClick={openReleases}>
                What's new
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <Button variant="outline" disabled={status === "checking"} onClick={() => void check()}>
            Check now
          </Button>
          <p role="status" className="text-sm text-muted-foreground empty:hidden">
            {status === "checking" && "Checking…"}
            {status === "current" && "You have the newest version."}
          </p>
        </>
      )}
      {(error ?? (asking ? null : problem)) && (
        <p role="alert" className="text-sm break-words text-destructive">
          {error ? `${update ? "The update wasn't installed" : "Couldn't check for updates"}: ${error}` : problem}
        </p>
      )}

      <Dialog open={asking || installing} onOpenChange={(open) => !open && busy === null && !installing && setAsking(false)}>
        <DialogContent className={busy || installing ? "max-w-md [&>button]:hidden" : "max-w-md"}>
          {busy || installing ? (
            <>
              <DialogTitle>{busy ?? "Installing the update…"}</DialogTitle>
              <DialogDescription>
                {busy
                  ? "A plan with many photos can take a few minutes."
                  : `${percent === null ? "Downloading" : `${percent}% downloaded`}. Groundwork will restart when it's done.`}
              </DialogDescription>
            </>
          ) : (
            <>
              <DialogTitle>Back up your plans first?</DialogTitle>
              <DialogDescription>
                Updating doesn't change your plans. A backup is there in case you ever need to go back.
              </DialogDescription>
              {problem && (
                <p role="alert" className="text-sm break-words text-destructive">
                  {problem}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="ghost" onClick={() => setAsking(false)}>
                  Not now
                </Button>
                <Button variant="outline" onClick={startInstall}>
                  Install without a backup
                </Button>
                <Button onClick={() => void backUpThenInstall()}>Back up and install…</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
