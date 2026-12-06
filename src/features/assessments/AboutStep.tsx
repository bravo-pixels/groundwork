import type { AssessmentGuideline } from "@/lib/schema/assessmentGuideline";
import { Link } from "react-router";
import { ExternalLink } from "@/components/ExternalLink";
import { guidelineLinkCounts } from "@/features/references/referenceLinks";
import { emptyReferences } from "@/lib/schema/references";
import { usePlanStore } from "@/stores/plan";

/**
 * A guideline's introduction: a short summary in Groundwork's words, its
 * steps, and links — to the publication itself (OSU's text stays where OSU
 * publishes it; see docs/assessments.md), and how many references, videos and
 * related guidelines it has, linking to them on References.
 */
export function AboutStep({ guideline }: { guideline: AssessmentGuideline }) {
  const linkClass = "underline underline-offset-2 hover:text-foreground";
  const references = usePlanStore((state) => state.references) ?? emptyReferences();
  // References gathers every link (docs/margin-objects.md, settled answer 2); here, just how many.
  const counts = guidelineLinkCounts(guideline.id, references);
  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-prose">
        <h2 className="heading-2">About this guideline</h2>
        <p className="mt-2 text-sm">{guideline.about.summary}</p>
      </div>

      <section aria-labelledby="about-steps">
        <h3 id="about-steps" className="heading-3">
          How to use it
        </h3>
        <ol className="mt-2 flex max-w-prose list-decimal flex-col gap-1 pl-5 text-sm">
          {guideline.about.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          {guideline.about.time ?? "Plan on 30 minutes to an hour outside for each worksheet."} {guideline.about.help}
        </p>
      </section>

      <section aria-labelledby="about-read" className="text-sm">
        <h3 id="about-read" className="heading-3">
          Read the guideline
        </h3>
        <p className="mt-2">
          <ExternalLink href={guideline.url} className={linkClass}>
            {guideline.publication}, <cite>{guideline.title}</cite>
          </ExternalLink>{" "}
          <span className="text-muted-foreground">
            — {guideline.authors}, {guideline.published}. OSU Extension catalog.
          </span>
        </p>
      </section>

      <section aria-labelledby="about-links" className="text-sm">
        <h3 id="about-links" className="heading-3">
          References and videos
        </h3>
        <p className="mt-2">
          {[
            counts.references ? `${counts.references} ${counts.references === 1 ? "reference" : "references"}` : "",
            counts.videos ? `${counts.videos} ${counts.videos === 1 ? "video" : "videos"}` : "",
            counts.related ? `${counts.related} related ${counts.related === 1 ? "guideline" : "guidelines"}` : "",
            counts.yours ? `${counts.yours} of your own` : "",
          ]
            .filter(Boolean)
            .join(" · ") || "No links yet"}{" "}
          —{" "}
          <Link to={`/references?section=assessment:${guideline.id}`} className={linkClass}>
            see them in References
          </Link>
        </p>
      </section>
    </div>
  );
}
