import { PrintCheckbox } from "@/features/export/PrintCheckbox";
import { PrintHeading } from "@/features/export/PrintHeading";
import { PrintList } from "@/features/export/PrintList";
import { OVERALL_CONDITIONS, type Assessment, type OverallCondition } from "@/lib/schema/assessment";
import type { AssessmentGuideline } from "@/lib/schema/assessmentGuideline";
import { CONDITION_LABELS } from "./labels";

function Conditions({ choices, value, about }: { choices: readonly OverallCondition[]; value: OverallCondition | null; about: string }) {
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 font-sans text-sm">
      {choices.map((condition) => (
        <span key={condition} className="inline-flex items-center gap-1.5">
          <PrintCheckbox checked={value === condition} label={`${about}, ${CONDITION_LABELS[condition]}`} />
          {CONDITION_LABELS[condition]}
        </span>
      ))}
    </p>
  );
}

/** The review after a worksheet: each question the guideline asks, with what was answered. */
export function ReviewPrint({ questions, review }: { questions: NonNullable<AssessmentGuideline["review"]>; review: Assessment["review"] }) {
  return (
    <div className="space-y-5">
      <h3 className="font-serif text-xl break-after-avoid">Review</h3>
      {questions.healthy && (
        <div>
          <PrintHeading>{questions.healthy.prompt}</PrintHeading>
          <div className="mt-2">
            <PrintList items={review.healthy} />
          </div>
        </div>
      )}
      {questions.concerns && (
        <div>
          <PrintHeading>{questions.concerns.prompt}</PrintHeading>
          <div className="mt-2">
            <PrintList items={review.concerns} />
          </div>
        </div>
      )}
      {questions.overallCondition && (
        <div className="break-inside-avoid">
          <PrintHeading>{questions.overallCondition.prompt}</PrintHeading>
          <div className="mt-2">
            <Conditions choices={questions.overallCondition.choices ?? OVERALL_CONDITIONS} value={review.overallCondition} about="Overall condition" />
          </div>
        </div>
      )}
      {questions.systems && (
        <div className="space-y-4">
          <PrintHeading>{questions.systems.prompt}</PrintHeading>
          {questions.systems.systems.map((system) => {
            const saved = review.systems[system.id];
            return (
              <div key={system.id} className="space-y-2 break-inside-avoid">
                <p className="font-sans text-sm font-medium">{system.title}</p>
                <Conditions choices={questions.systems!.choices} value={saved?.condition ?? null} about={system.title} />
                <p className="font-sans text-xs text-muted-foreground">{system.prompt}</p>
                <PrintList items={saved?.actions ?? []} blankLines={2} />
              </div>
            );
          })}
        </div>
      )}
      {questions.investigate && (
        <div>
          <PrintHeading>{questions.investigate.prompt}</PrintHeading>
          <div className="mt-2">
            <PrintList items={review.investigate} />
          </div>
        </div>
      )}
    </div>
  );
}
