import { NavLink } from "react-router";
import type { Assessment } from "@/lib/schema/assessment";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import type { GuidelineEntry } from "@/lib/schema/guidelines";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { cn } from "@/lib/utils";
import { AboutStep } from "./AboutStep";
import { progress } from "./derive";
import { ReviewStep } from "./ReviewStep";
import { stepsOf } from "./steps";
import { SummaryStep } from "./SummaryStep";
import { WorksheetStep } from "./WorksheetStep";

interface AssessmentPageProps {
  adapter: StorageAdapter;
  entry: GuidelineEntry & { content: NonNullable<GuidelineEntry["content"]> };
  assessment: Assessment;
  /** The step in the address, or undefined for the first. */
  stepSlug: string | undefined;
}

/**
 * One guideline's assessment, in its own steps (see docs/assessments.md):
 * About, then each worksheet (with a Review after the one it reviews), then
 * Summary for your plan. Each step
 * saves on its own.
 */
export function AssessmentPage({ adapter, entry, assessment, stepSlug }: AssessmentPageProps) {
  const guideline = entry.content;
  const steps = stepsOf(guideline);
  const step = steps.find((candidate) => candidate.slug === stepSlug) ?? steps[0]!;
  const guidelineId: GuidelineId = entry.id;
  // Remount a step when it's revisited, so it starts from what's saved.
  const key = `${guidelineId}:${step.slug}`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">Resource assessment · {entry.publication}</p>
        <h1 className="heading-1">{entry.shortTitle}</h1>
      </div>

      <nav aria-label={`${entry.shortTitle} steps`}>
        <ol className="flex flex-wrap gap-1 border-b border-border pb-2">
          {steps.map((s, i) => {
            const worksheet = s.kind === "worksheet" ? progress(guideline, s.slug, assessment.answers, assessment.responses) : null;
            return (
              <li key={s.slug}>
                <NavLink
                  to={`/assessments/${guidelineId}/${s.slug}`}
                  className={() =>
                    cn(
                      "block rounded-md px-3 py-1.5 text-sm hover:bg-muted",
                      s.slug === step.slug && "bg-accent text-accent-foreground hover:bg-accent",
                    )
                  }
                  aria-current={s.slug === step.slug ? "step" : undefined}
                >
                  {i + 1}. {s.label}
                  {worksheet && (
                    <span className="ml-1 text-xs opacity-80">
                      ({worksheet.answered}/{worksheet.total})
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ol>
      </nav>

      {step.kind === "about" && <AboutStep guideline={guideline} />}
      {step.kind === "worksheet" && (
        <WorksheetStep
          key={key}
          adapter={adapter}
          guidelineId={guidelineId}
          guideline={guideline}
          worksheet={guideline.worksheets.find((w) => w.id === step.slug)!}
          initial={assessment}
        />
      )}
      {step.kind === "review" && (
        <ReviewStep key={key} adapter={adapter} guidelineId={guidelineId} guideline={guideline} initial={assessment} />
      )}
      {step.kind === "summary" && (
        <SummaryStep key={key} adapter={adapter} guidelineId={guidelineId} guideline={guideline} initial={assessment} />
      )}
    </div>
  );
}
