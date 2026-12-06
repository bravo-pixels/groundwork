import { Link } from "react-router";
import { fileManagerName } from "@/lib/platform";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: CLAUDE.md *Data model*, docs/plans.md, docs/settings.md, the
 * Welcome screen (Onboarding.tsx) and Settings → Your plans (PlansSection.tsx).
 * The file browser's name comes from fileManagerName() (src/lib/platform.ts).
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** Where your plan is saved (docs/help.md, topic 3). */
export function PlanFolderTopic() {
  return (
    <>
      <p>
        Your plan is a folder on your computer: the one you chose when you started. There's no account and no
        Groundwork server. Everything you write, and every photo and file you add, is saved in that folder.
      </p>
      <p>
        <strong className="font-medium">It's an ordinary folder.</strong> Inside, your photos are photos and your
        attachments are copies of the files you added, with names you'll recognize. You could copy the folder to a
        USB drive, and it would hold your whole plan. To see it, go to <em>Settings</em>, find the plan under{" "}
        <em>Your plans</em>, and choose <em>Show in {fileManagerName()}</em>.
      </p>
      <p>
        <strong className="font-medium">Keeping it in iCloud Drive or Dropbox.</strong> You can keep your plan folder
        in any folder your computer syncs, such as iCloud Drive, Dropbox or OneDrive. Groundwork doesn't sync anything
        itself; your sync service copies the folder to your other computers the way it copies anything else.
      </p>
      <p>
        Use the plan on one computer at a time, and give your sync service a moment to finish before you open it on
        another. If both computers change the plan before syncing catches up, one set of changes can be lost.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="plan-folder-edit" question="Can I change the files in the folder myself?">
        You can open your photos and attachments, but leave the rest to Groundwork. The files ending in{" "}
        <em>.json</em> hold your writing in a form Groundwork checks each time it opens the plan, and a change made
        outside the app can stop the plan from opening.
      </HelpQuestion>
      <HelpQuestion id="plan-folder-moved" question="I moved or renamed the folder, and now Groundwork can't find it.">
        Go to <em>Settings</em>. Under <em>Your plans</em>, the plan says <em>can't be found</em>; choose{" "}
        <em>Find it…</em> and pick the folder where it is now.
      </HelpQuestion>
      <HelpQuestion id="plan-folder-is-backup" question="My plan is in iCloud Drive. Is that a backup?">
        Not quite. Syncing copies mistakes and deletions to every computer, too. Save a backup now and then as well:
        see <Link to={{ hash: "backups" }} className={linkClass}>Backups</Link>.
      </HelpQuestion>

      <p>
        Go to{" "}
        <Link to="/settings" className={linkClass}>
          Settings
        </Link>
        .
      </p>
    </>
  );
}
