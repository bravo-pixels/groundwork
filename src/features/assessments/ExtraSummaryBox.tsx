import { RichTextEditor } from "@/components/RichTextEditor";
import type { RecordEntry } from "@/lib/schema/assessment";
import type { AssessmentGuideline, RecordsSection } from "@/lib/schema/assessmentGuideline";

/**
 * A summary box the plan template adds for this guideline — e.g. Soil's
 * "Major soil map units" — with the fill-in table it draws on shown beside it.
 */
export function ExtraSummaryBox({
  box,
  records,
  recordsSection,
  initialContent,
  onChange,
}: {
  box: AssessmentGuideline["summaryBoxes"][number];
  records: RecordEntry[] | null;
  recordsSection: RecordsSection | undefined;
  initialContent: string;
  onChange: (html: string) => void;
}) {
  const headingId = `summary-extra-${box.id}`;
  return (
    <section className="flex flex-col gap-3" aria-labelledby={headingId}>
      <h3 id={headingId} className="heading-3">
        {box.title}
      </h3>
      <p id={`${headingId}-prompt`} className="max-w-prose text-sm text-muted-foreground">
        {box.prompt}
      </p>
      {records && recordsSection && (
        <div className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-card-foreground">
          <p className="text-xs text-muted-foreground">Your {recordsSection.title.toLowerCase()} entries, from the worksheet</p>
          {records.length === 0 ? (
            <p className="mt-1 text-muted-foreground">None listed yet.</p>
          ) : (
            <ul className="mt-1 flex flex-col gap-0.5">
              {records.map((entry) => (
                <li key={entry.id}>
                  {recordsSection.fields
                    .map((field) => entry.values[field.id])
                    .filter(Boolean)
                    .join(", ")}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <RichTextEditor
        id={`${headingId}-editor`}
        ariaLabelledBy={headingId}
        ariaDescribedBy={`${headingId}-prompt`}
        size="short"
        initialContent={initialContent}
        onChange={onChange}
      />
    </section>
  );
}
