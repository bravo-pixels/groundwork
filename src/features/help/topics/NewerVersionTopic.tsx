import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: the read-only note (AppShell.tsx, newerVersionReason in
 * src/lib/storage/ReadOnlyAdapter.ts), docs/audit-2026-11.md A-04,
 * docs/releasing.md, docs/updates.md; and the update note
 * (src/features/plans/PlanNeedsUpdate.tsx, needsUpdateReason), docs/migrations.md.
 */

/** A plan you can read but not change: opened by a newer Groundwork, or waiting on an update (docs/help.md, topic 10). */
export function NewerVersionTopic() {
  return (
    <>
      <p>
        There are two reasons a plan opens read-only. A note at the top of every page says which.
      </p>
      <h3 className="heading-3 mt-2">A newer Groundwork opened it</h3>
      <p>
        Each time Groundwork opens a plan, it writes its version number in the plan folder. If you then open the plan
        with an older Groundwork, such as on a second computer that hasn't been updated, the older one sees that and
        opens the plan read-only. A note at the top of every page says so.
      </p>
      <p>
        <strong className="font-medium">Why.</strong> A newer Groundwork may save things an older one doesn't know
        about. If the older one saved your plan, it would leave those out, and that part of your work would be lost.
        Read-only keeps it safe.
      </p>
      <p>
        <strong className="font-medium">What to do.</strong> You can read everything as usual; changes just won't save.
        To make changes, install the newer Groundwork on this computer, the version the note names or later. Your plan
        then opens as usual.
      </p>

      <h3 className="heading-3 mt-2">The plan needs a small update</h3>
      <p>
        Now and then a new Groundwork stores part of a plan differently, such as when something it used to keep is no
        longer used. The first time it opens a plan saved the old way, the note says what will change, naming the parts
        of your plan it touches. Groundwork never changes your saved plan without telling you first.
      </p>
      <p>
        <strong className="font-medium">What to do.</strong> Read the note, copy down anything you want to keep, choose{" "}
        <em>Save a backup first…</em> if you like, then <em>Update the plan</em>. The plan opens as usual after that.
        The update can only be undone from a backup.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="newer-version-lost" question="Did I lose anything?">
        No. Nothing has been changed; read-only is what makes sure of that. An update changes only what its note
        says.
      </HelpQuestion>
      <HelpQuestion id="newer-version-avoid" question="How do I keep a newer Groundwork from locking out an older one?">
        Update Groundwork on every computer you use it on at the same time.
      </HelpQuestion>
    </>
  );
}
