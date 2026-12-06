import { Link } from "react-router";
import { platform } from "@/lib/platform";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: docs/backup.md, docs/plans.md (Export and import), Settings → Back
 * up and restore (BackupSection.tsx, RestoreFromBackup.tsx), the Welcome screen.
 * The iCloud question shows only on a Mac (src/lib/platform.ts).
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** Backups (docs/help.md, topic 4). */
export function BackupsTopic() {
  return (
    <>
      <p>
        A backup is your whole plan, with its photos and files, saved as one file you can keep somewhere safe. If your
        computer is lost or something goes wrong, you can bring your plan back from it.
      </p>
      <p>
        <strong className="font-medium">Making a backup.</strong> Go to <em>Settings</em>, and under{" "}
        <em>Back up and restore</em> choose <em>Save a backup…</em>. Groundwork suggests a name with today's date,
        saves a zip file where you choose, and checks it can be opened before saying it's done. Keep it somewhere
        other than this computer: a USB drive, or a different cloud service from the one your plan is in.
      </p>
      <p>
        Groundwork doesn't make backups on its own, so make one whenever you'd hate to lose what you've done: after a
        long session, before a trip, and each year when you do your annual review.
      </p>
      <p>
        <strong className="font-medium">Restoring a backup.</strong> Choose <em>Restore from a backup…</em> in
        Settings, pick the zip file, then pick where to put it. Groundwork unpacks it into a new folder and adds it to{" "}
        <em>Your plans</em>; the plan you have now isn't changed. Then choose <em>Open it now</em>, or stay where you
        are and open it later. On a new computer, the same button is on the Welcome screen.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="backups-read" question="Can I open the backup to read my plan?">
        Not easily: it's made for restoring into Groundwork, not for reading. For a copy anyone can read, choose{" "}
        <em>Save a readable copy…</em>, which makes a PDF of your plan.
      </HelpQuestion>
      <HelpQuestion id="backups-two-plans" question="I restored a backup, and now I have two plans. Which is which?">
        The restored one is labelled with the date you restored it. Both are listed under <em>Your plans</em> in
        Settings, where you can open either one. If you no longer want one, <em>Remove from this list</em> takes it
        off the list and leaves its folder where it is.
      </HelpQuestion>
      {/* Only a Mac has the iCloud placeholders the backup stops for (backup.rs, is_cloud_placeholder). */}
      {platform() === "mac" && (
        <HelpQuestion id="backups-cloud" question="The backup stopped, saying some files are still in iCloud.">
          Your plan is in iCloud Drive, and some photos or files are kept only in iCloud, not on this computer. In Finder,
          Control-click the folder the message names, choose <em>Download Now</em>, and save the backup again once it has
          finished.
        </HelpQuestion>
      )}
      <HelpQuestion id="backups-all" question="I have more than one plan. Do I back up each one?">
        You can, or choose <em>Back up all my plans…</em>, which saves one backup for each plan into a folder you
        pick.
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
