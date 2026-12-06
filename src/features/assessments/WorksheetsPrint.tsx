import type { Assessment } from "@/lib/schema/assessment";
import type { AssessmentGuideline } from "@/lib/schema/assessmentGuideline";
import { ChecklistPrint } from "./ChecklistPrint";
import { QuestionsPrint } from "./QuestionsPrint";
import { RecordsPrint } from "./RecordsPrint";
import { ReviewPrint } from "./ReviewPrint";
import { stepsOf } from "./steps";

/**
 * A guideline's filled-in worksheets, for the appendix (docs/printing.md,
 * decision 1): each worksheet in the order the guideline does them, with the
 * review right after the worksheet it reviews.
 */
export function WorksheetsPrint({ guideline, assessment }: { guideline: AssessmentGuideline; assessment: Assessment }) {
  return stepsOf(guideline).map((step) => {
    if (step.kind === "review" && guideline.review) {
      return <ReviewPrint key="review" questions={guideline.review} review={assessment.review} />;
    }
    const worksheet = guideline.worksheets.find((w) => w.id === step.slug);
    if (step.kind !== "worksheet" || !worksheet) return null;
    return (
      <div key={worksheet.id} className="space-y-5">
        <div className="break-after-avoid">
          {/* The canon's titles already say which worksheet ("Worksheet 1: …"). */}
          <h3 className="font-serif text-xl">{worksheet.title}</h3>
          {worksheet.instructions && <p className="mt-1 font-sans text-xs text-muted-foreground">{worksheet.instructions}</p>}
        </div>
        {worksheet.sections.map((section) =>
          section.kind === "records" ? (
            <RecordsPrint key={section.id} section={section} entries={assessment.records[section.id] ?? []} />
          ) : section.kind === "questions" ? (
            <QuestionsPrint key={section.id} section={section} responses={assessment.responses} />
          ) : (
            <ChecklistPrint key={section.id} section={section} columnLabels={worksheet.columnLabels} answers={assessment.answers} />
          ),
        )}
      </div>
    );
  });
}
