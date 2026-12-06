import type { AssessmentGuideline } from "@/lib/schema/assessmentGuideline";

type StepKind = "about" | "worksheet" | "review" | "summary";
export interface Step {
  /** The step's address: `about`, a worksheet's id, `review`, or `summary`. */
  slug: string;
  label: string;
  kind: StepKind;
}

/**
 * A guideline's steps, in the order its paper does them: About, then each
 * worksheet — with the review right after the worksheet it reviews — then
 * the summary for the plan.
 */
export function stepsOf(guideline: AssessmentGuideline): Step[] {
  const steps: Step[] = [{ slug: "about", label: "About", kind: "about" }];
  guideline.worksheets.forEach((worksheet, i) => {
    // A guideline with one worksheet (Economics) calls it just "Worksheet", as its paper does.
    const label = guideline.worksheets.length === 1 ? "Worksheet" : `Worksheet ${i + 1}`;
    steps.push({ slug: worksheet.id, label, kind: "worksheet" });
    if (guideline.review && worksheet.id === guideline.review.afterWorksheet) {
      steps.push({ slug: "review", label: "Review", kind: "review" });
    }
  });
  steps.push({ slug: "summary", label: "Summary for your plan", kind: "summary" });
  return steps;
}
