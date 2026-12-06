import { Link } from "react-router";
import { fileManagerName } from "@/lib/platform";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: docs/plans.md, docs/settings.md (Your plans), PlansSection.tsx,
 * the Welcome screen (Onboarding.tsx). The file browser's name comes from
 * fileManagerName() (src/lib/platform.ts).
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** More than one plan, or a new computer (docs/help.md, topic 9). */
export function PlansTopic() {
  return (
    <>
      <p>
        Each plan is its own folder, so a second property gets a plan of its own. Groundwork keeps a list of your plans
        and has one open at a time; its name is under the logo at the top of the sidebar.
      </p>
      <p>
        <strong className="font-medium">A second plan.</strong> In <em>Settings</em>, under <em>Your plans</em>, choose{" "}
        <em>Start a new plan…</em>. Groundwork asks for the property's name, makes a folder for it where you choose, and
        opens it. To switch between plans, choose <em>Open</em> beside the one you want. Nothing is shared between
        plans: each has its own contacts, photos and everything else.
      </p>
      <p>
        <strong className="font-medium">A new computer.</strong> How you bring your plan depends on where it is:
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>
          In iCloud Drive, Dropbox or another synced folder: once the folder has synced to the new computer, choose{" "}
          <em>Choose your plan folder</em> on the Welcome screen and pick it. Groundwork opens the plan that's in it.
        </li>
        <li>
          Copied across on a USB drive or another way: put the folder where you'd like to keep it, then do the same.
        </li>
        <li>
          In a backup: on the Welcome screen, choose <em>Restore from a backup</em>, and pick the backup file.
        </li>
      </ul>
      <p>
        Once a plan is open, more can be added the same ways from <em>Settings</em>, with <em>Open a plan folder…</em>{" "}
        and <em>Restore from a backup…</em>.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="plans-remove" question="How do I get rid of a plan I don't need?">
        In <em>Settings</em>, choose <em>Remove from this list</em> beside it. That takes it off Groundwork's list but
        leaves its folder where it is, so nothing is deleted. Delete the folder yourself in {fileManagerName()} if you're sure.
      </HelpQuestion>
      <HelpQuestion id="plans-two-computers" question="I use Groundwork on two computers. Anything to watch for?">
        Use the plan on one at a time, and keep both computers on the same version of Groundwork. If one is newer, the
        other can only read the plan:{" "}
        <Link to={{ hash: "newer-version" }} className={linkClass}>
          see below
        </Link>
        .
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
