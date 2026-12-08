import { Link } from "react-router";
import { ExternalLink } from "@/components/ExternalLink";
import { Logo } from "@/components/Logo";
import { APP_VERSION, SOURCE_URL } from "@/lib/version";
import { ProblemLog } from "./ProblemLog";

/**
 * Version, license, source and the notice for OSU's course material
 * (docs/settings.md). The notice's wording matches NOTICE.md; change both together.
 */
export function AboutSection() {
  return (
    <section aria-labelledby="about-heading" className="flex items-start gap-8">
      <div className="flex max-w-prose flex-col gap-2">
        <h2 id="about-heading" className="heading-2">
          About Groundwork
        </h2>
        <p className="text-sm text-foreground">
          Version {APP_VERSION}
          {import.meta.env.DEV && " (dev)"}
        </p>
        <ProblemLog />
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Groundwork</span> is open-source software released under the
          MIT License. © 2026 BravoPixels.
        </p>
        <p className="text-sm text-muted-foreground">
          Course assessments and curriculum content are © Oregon State University and used with permission from the
          OSU Extension Land Steward Course. This content isn’t covered by the MIT License. Groundwork is an independent
          project and isn’t endorsed by or affiliated with Oregon State University.
        </p>
        <p className="text-sm text-muted-foreground">
          Linked resources belong to their respective owners. Plans made with Groundwork don’t replace professional
          natural resource advice.
        </p>
        <p className="text-sm text-muted-foreground">
          <Link to="/settings/licenses" className="text-foreground underline underline-offset-2">
            Open-source licenses
          </Link>{" "}
          of the software Groundwork is built on.
        </p>
        <p className="text-sm text-muted-foreground">
          Source code:{" "}
          <ExternalLink href={SOURCE_URL} className="text-foreground underline underline-offset-2">
            {SOURCE_URL.replace("https://", "")}
          </ExternalLink>
        </p>
      </div>
      <Logo size={96} />
    </section>
  );
}
