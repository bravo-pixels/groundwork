import { PrintField } from "@/features/export/PrintField";
import { PrintHeading } from "@/features/export/PrintHeading";
import { PrintList } from "@/features/export/PrintList";
import { PrintRichText } from "@/features/export/PrintRichText";
import type { Assessment } from "@/lib/schema/assessment";
import type { GuidelineEntry } from "@/lib/schema/guidelines";
import { formatPlanDate } from "@/lib/schema/planDate";

/**
 * Templates pp. 6–9: one guideline's summary — the date assessed, goals for
 * the resource, main findings, any boxes the template adds for it (Soil's
 * map units), and potential follow-up actions.
 */
export function SummaryPrint({ entry, assessment }: { entry: GuidelineEntry; assessment: Assessment }) {
  const { summary } = assessment;
  return (
    <>
      <dl>
        <PrintField label="Date assessed">{assessment.assessedOn ? formatPlanDate(assessment.assessedOn) : ""}</PrintField>
      </dl>
      <div>
        <PrintHeading>Goals for this resource</PrintHeading>
        <div className="mt-2">
          <PrintList items={summary.goals} />
        </div>
      </div>
      <div>
        <PrintHeading>Main findings</PrintHeading>
        <div className="mt-2">
          <PrintRichText
            html={summary.findings}
            prompt="Summarize the main findings of the assessment: resource concerns, healthy conditions, other results."
          />
        </div>
      </div>
      {(entry.content?.summaryBoxes ?? []).map((box) => (
        <div key={box.id}>
          <PrintHeading>{box.title}</PrintHeading>
          <div className="mt-2">
            <PrintRichText html={summary.extra[box.id] ?? ""} prompt={box.prompt} lines={4} />
          </div>
        </div>
      ))}
      <div>
        <PrintHeading>Potential follow-up actions</PrintHeading>
        <div className="mt-2">
          <PrintList items={summary.followUps} blankLines={4} />
        </div>
      </div>
    </>
  );
}
