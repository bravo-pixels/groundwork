import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ExternalLink } from "@/components/ExternalLink";
import { installedFromDeb } from "@/lib/tauri/updater";
import { SOURCE_URL } from "@/lib/version";
import { HelpQuestion } from "../HelpQuestion";

/* Describes: docs/updates.md, UpdatesSection.tsx and the sidebar's note (AppShell.tsx). */

/** Getting a new version (docs/help.md). */
export function UpdatesTopic() {
  const [fromDeb, setFromDeb] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void installedFromDeb().then((answer) => {
      if (!cancelled) setFromDeb(answer);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <p>
        When Groundwork opens, it looks for a new version. If there is one, a link appears at the bottom of the sidebar.
        Nothing is installed until you choose <em>Install and restart…</em> in{" "}
        <Link to="/settings" className="underline underline-offset-2 hover:text-foreground">
          Settings
        </Link>
        . You can save a backup of your plans first.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="updates-private" question="Does this send anything about my plan?">
        No. Groundwork asks GitHub which version is newest. As with any website, GitHub can see your internet address.
        Nothing from your plan is sent. Groundwork's{" "}
        <ExternalLink href={`${SOURCE_URL}/blob/main/PRIVACY.md`} className="underline underline-offset-2 hover:text-foreground">
          privacy statement
        </ExternalLink>{" "}
        says the rest.
      </HelpQuestion>
      <HelpQuestion id="updates-off" question="Can I turn it off?">
        Yes. In Settings, untick <em>Check for a new version when Groundwork opens</em>. You can still choose{" "}
        <em>Check now</em> whenever you like.
      </HelpQuestion>
      {/* Only a copy installed from a .deb is sent to the download page (updater.ts, checkForUpdate). */}
      {fromDeb && (
        <HelpQuestion id="updates-deb" question="Why does mine send me to a download page?">
          Groundwork was installed on this Linux computer from a .deb file, so a new version is installed the same way.
        </HelpQuestion>
      )}
    </>
  );
}
